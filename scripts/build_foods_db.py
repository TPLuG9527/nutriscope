"""Build data/foods.json and data/foods.min.json from official USDA FDC archives.

Usage:
  python scripts/build_foods_db.py

Inputs:
  - data/raw/foundation_*.zip (latest release preferred)
  - data/raw/sr_legacy_2018-04.zip
  - data/dri-china-2023.json

Outputs:
  - data/foods.json
  - data/foods.min.json
"""

from __future__ import annotations

import json
import re
import sys
import zipfile
from collections import Counter
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

from pypinyin import Style, lazy_pinyin

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(Path(__file__).resolve().parent))

from catalog_animal_pantry import ANIMAL_PANTRY_CATALOG
from catalog_plants import PLANT_CATALOG

RAW_DIR = ROOT / "data" / "raw"
DRI_PATH = ROOT / "data" / "dri-china-2023.json"
OUT_PRETTY = ROOT / "data" / "foods.json"
OUT_MIN = ROOT / "data" / "foods.min.json"

SCHEMA_VERSION = "1.0.0"

NUTRIENT_KEYS = [
    "kcal", "kj", "protein_g", "fat_g", "carbs_g", "fiber_g", "net_carbs_g", "sugar_g", "water_g",
    "saturated_fat_g", "monounsaturated_fat_g", "polyunsaturated_fat_g", "omega3_g", "omega6_g", "cholesterol_mg",
    "vit_a_ug", "vit_b1_mg", "vit_b2_mg", "vit_b3_mg", "vit_b5_mg", "vit_b6_mg", "folate_ug", "vit_b12_ug",
    "vit_c_mg", "vit_d_ug", "vit_e_mg", "vit_k_ug",
    "calcium_mg", "iron_mg", "zinc_mg", "magnesium_mg", "potassium_mg", "sodium_mg", "selenium_ug",
    "phosphorus_mg", "copper_mg", "manganese_mg",
]

ROUND_DECIMALS = {
    "kcal": 1, "kj": 0, "protein_g": 2, "fat_g": 2, "carbs_g": 2, "fiber_g": 2,
    "net_carbs_g": 2, "sugar_g": 2, "water_g": 1,
    "saturated_fat_g": 2, "monounsaturated_fat_g": 2, "polyunsaturated_fat_g": 2,
    "omega3_g": 3, "omega6_g": 3, "cholesterol_mg": 1,
    "vit_a_ug": 1, "vit_b1_mg": 3, "vit_b2_mg": 3, "vit_b3_mg": 2, "vit_b5_mg": 3,
    "vit_b6_mg": 3, "folate_ug": 1, "vit_b12_ug": 2, "vit_c_mg": 1, "vit_d_ug": 2,
    "vit_e_mg": 2, "vit_k_ug": 1,
    "calcium_mg": 1, "iron_mg": 2, "zinc_mg": 2, "magnesium_mg": 1, "potassium_mg": 1,
    "sodium_mg": 1, "selenium_ug": 1, "phosphorus_mg": 1, "copper_mg": 3, "manganese_mg": 3,
}

# Normalize description strings for resilient exact matching (handles nbsp, extra spaces, trailing commas).
def norm_desc(text: str) -> str:
    return re.sub(r"\s+", " ", (text or "").replace("\xa0", " ")).strip().lower()


def load_archive(zip_path: Path, top_key: str) -> list[dict[str, Any]]:
    with zipfile.ZipFile(zip_path) as zf:
        json_name = next(n for n in zf.namelist() if n.endswith(".json"))
        payload = json.loads(zf.read(json_name))
    return payload[top_key]


def extract_raw_nutrients(item: dict[str, Any]) -> dict[int, float]:
    out: dict[int, float] = {}
    for fn in item.get("foodNutrients", []):
        nut = fn.get("nutrient") or {}
        nid = nut.get("id")
        amt = fn.get("amount")
        if nid is None or amt is None:
            continue
        try:
            val = float(amt)
        except (TypeError, ValueError):
            continue
        if val < 0:
            continue
        out[int(nid)] = val
    return out


def first_present(raw: dict[int, float], ids: list[int]) -> float | None:
    for nid in ids:
        if nid in raw:
            return raw[nid]
    return None


def round_val(key: str, val: float | None) -> float | int | None:
    if val is None:
        return None
    if val == 0:
        return 0
    dec = ROUND_DECIMALS[key]
    r = round(float(val), dec)
    if dec == 0:
        return int(r)
    return int(r) if r == int(r) else r


def map_nutrients(item: dict[str, Any]) -> dict[str, float | int | None]:
    raw = extract_raw_nutrients(item)

    kcal = first_present(raw, [1008, 2047, 2048])
    kj = first_present(raw, [1062])
    if kcal is None and kj is not None:
        kcal = kj / 4.184
    if kj is None and kcal is not None:
        kj = kcal * 4.184

    protein = first_present(raw, [1003])
    fat = first_present(raw, [1004, 1085])
    carbs = first_present(raw, [1005, 1050])
    fiber = first_present(raw, [1079, 2033])
    if carbs is not None:
        if fiber is not None:
            net_carbs = max(0.0, carbs - fiber)
        elif carbs == 0:
            net_carbs = 0.0
        else:
            net_carbs = None
    else:
        net_carbs = None

    sugar = first_present(raw, [2000, 1063])
    water = first_present(raw, [1051])

    sat_fat = first_present(raw, [1258])
    mono_fat = first_present(raw, [1292])
    poly_fat = first_present(raw, [1293])

    # Omega-3: sum measured distinct n-3 isomers without turning unmeasured into 0.
    n3_parts: list[float] = []
    if 1404 in raw:
        n3_parts.append(raw[1404])
    elif 1270 in raw and 1321 not in raw:
        n3_parts.append(raw[1270])
    for pair in ([1278, 2023], [1280, 2024], [1272, 2025]):
        v = first_present(raw, pair)
        if v is not None:
            n3_parts.append(v)
    for nid in (1405, 1407):
        if nid in raw:
            n3_parts.append(raw[nid])
    omega3 = sum(n3_parts) if n3_parts else None

    # Omega-6: sum measured distinct n-6 isomers.
    n6_parts: list[float] = []
    if 1316 in raw:
        n6_parts.append(raw[1316])
    elif 1269 in raw:
        n6_parts.append(raw[1269])
    for nid in (1321, 1313, 1406):
        if nid in raw:
            n6_parts.append(raw[nid])
    aa = first_present(raw, [1408, 1271])
    if aa is not None:
        n6_parts.append(aa)
    omega6 = sum(n6_parts) if n6_parts else None

    cholesterol = first_present(raw, [1253])

    vit_a = first_present(raw, [1106])
    vit_b1 = first_present(raw, [1165])
    vit_b2 = first_present(raw, [1166])
    vit_b3 = first_present(raw, [1167])
    vit_b5 = first_present(raw, [1170])
    vit_b6 = first_present(raw, [1175])
    folate = first_present(raw, [1190, 1177, 1187])
    vit_b12 = first_present(raw, [1178])
    vit_c = first_present(raw, [1162])

    vit_d = first_present(raw, [1114])
    if vit_d is None and (1111 in raw or 1112 in raw):
        vit_d = raw.get(1111, 0.0) + raw.get(1112, 0.0)

    vit_e = first_present(raw, [1109, 2068])

    k1 = raw.get(1185)
    mk4 = raw.get(1183)
    if k1 is not None or mk4 is not None:
        vit_k = (k1 or 0.0) + (mk4 or 0.0)
    else:
        vit_k = None

    values = {
        "kcal": kcal,
        "kj": kj,
        "protein_g": protein,
        "fat_g": fat,
        "carbs_g": carbs,
        "fiber_g": fiber,
        "net_carbs_g": net_carbs,
        "sugar_g": sugar,
        "water_g": water,
        "saturated_fat_g": sat_fat,
        "monounsaturated_fat_g": mono_fat,
        "polyunsaturated_fat_g": poly_fat,
        "omega3_g": omega3,
        "omega6_g": omega6,
        "cholesterol_mg": cholesterol,
        "vit_a_ug": vit_a,
        "vit_b1_mg": vit_b1,
        "vit_b2_mg": vit_b2,
        "vit_b3_mg": vit_b3,
        "vit_b5_mg": vit_b5,
        "vit_b6_mg": vit_b6,
        "folate_ug": folate,
        "vit_b12_ug": vit_b12,
        "vit_c_mg": vit_c,
        "vit_d_ug": vit_d,
        "vit_e_mg": vit_e,
        "vit_k_ug": vit_k,
        "calcium_mg": first_present(raw, [1087]),
        "iron_mg": first_present(raw, [1089]),
        "zinc_mg": first_present(raw, [1095]),
        "magnesium_mg": first_present(raw, [1090]),
        "potassium_mg": first_present(raw, [1092]),
        "sodium_mg": first_present(raw, [1093]),
        "selenium_ug": first_present(raw, [1103]),
        "phosphorus_mg": first_present(raw, [1091]),
        "copper_mg": first_present(raw, [1098]),
        "manganese_mg": first_present(raw, [1101]),
    }

    return {k: round_val(k, values[k]) for k in NUTRIENT_KEYS}


def measured_count(per_100g: dict[str, float | int | None]) -> int:
    return sum(1 for v in per_100g.values() if v is not None)


def compute_derived(per_100g: dict[str, float | int | None]) -> dict[str, Any]:
    kcal = per_100g["kcal"]
    p = per_100g["protein_g"] or 0.0
    f = per_100g["fat_g"] or 0.0
    c = per_100g["carbs_g"] or 0.0

    p_per_100kcal = None
    if kcal is not None and kcal > 0 and per_100g["protein_g"] is not None:
        p_per_100kcal = round((per_100g["protein_g"] / kcal) * 100.0, 1)

    p_e = max(0.0, p * 4.0)
    c_e = max(0.0, c * 4.0)
    f_e = max(0.0, f * 9.0)
    total = p_e + c_e + f_e
    if total > 0:
        c_pct = round(c_e / total * 100.0, 1)
        p_pct = round(p_e / total * 100.0, 1)
        f_pct = round(max(0.0, 100.0 - c_pct - p_pct), 1)
    else:
        c_pct = p_pct = f_pct = 0.0

    return {
        "protein_per_100kcal": p_per_100kcal,
        "macro_energy_pct": {"carbs": c_pct, "protein": p_pct, "fat": f_pct},
    }


PORTION_UNIT_ZH = {
    "cup": "杯",
    "tablespoon": "大勺",
    "tbsp": "大勺",
    "teaspoon": "小勺",
    "tsp": "小勺",
    "slice": "片",
    "slices": "片",
    "piece": "块",
    "medium": "个（中等）",
    "large": "个（大）",
    "small": "个（小）",
    "oz": "盎司",
    "ounce": "盎司",
    "stalk": "根",
    "spear": "根",
    "fillet": "块鱼排",
    "clove": "瓣",
    "leaf": "片",
    "bunch": "把",
    "fruit": "个",
    "egg": "个",
    "tomatoes": "颗",
    "patty": "块肉饼",
    "serving": "份",
}

SKIP_MODIFIERS = ("nlea serving", "racc", "100 g", "100g", "undetermined")


def build_portions(entry: dict[str, Any], raw_item: dict[str, Any]) -> list[dict[str, Any]]:
    portions: list[dict[str, Any]] = []
    seen_grams: list[float] = []

    if entry.get("portion"):
        lz, le, g, note = entry["portion"]
        g_val = round(float(g), 1)
        if g_val == int(g_val):
            g_val = int(g_val)
        portions.append({"label_zh": lz, "label_en": le, "grams": g_val, "note_zh": note})
        seen_grams.append(float(g_val))

    # Convert up to 2 clean, distinct USDA household portions.
    for fp in sorted(raw_item.get("foodPortions", []), key=lambda x: x.get("sequenceNumber") or 99):
        if len(portions) >= 3:
            break
        gw = fp.get("gramWeight")
        if not gw or gw <= 0 or gw > 800:
            continue
        amt = fp.get("amount") or fp.get("value") or 1
        mu = ((fp.get("measureUnit") or {}).get("name") or "").strip().lower()
        mod = (fp.get("modifier") or "").strip()
        if any(s in mod.lower() for s in SKIP_MODIFIERS) or mu == "racc":
            continue
        if any(abs(float(gw) - sg) / max(sg, 1.0) < 0.12 for sg in seen_grams):
            continue

        unit_en = mu if mu and mu != "undetermined" else mod
        if not unit_en:
            continue
        label_en = f"{amt:g} {unit_en}".strip()
        if mod and mod.lower() not in unit_en.lower():
            label_en = f"{amt:g} {mod}".strip() if mu in ("", "undetermined") else f"{amt:g} {mu} ({mod})".strip()

        # Simple Chinese label conversion for clean common units only.
        label_zh = None
        for en_k, zh_v in PORTION_UNIT_ZH.items():
            if label_en.lower() in (f"{amt:g} {en_k}", f"{amt:g} {en_k}s") or re.fullmatch(
                rf"{amt:g}\s+{re.escape(en_k)}s?", label_en.lower()
            ):
                label_zh = f"{amt:g}{zh_v}"
                break
        if not label_zh and "cup" in label_en.lower() and "chopped" in label_en.lower():
            label_zh = f"{amt:g}杯（切碎）"
        elif not label_zh and "cup" in label_en.lower() and "sliced" in label_en.lower():
            label_zh = f"{amt:g}杯（切片）"
        elif not label_zh and "cup" in label_en.lower() and "cooked" in label_en.lower():
            label_zh = f"{amt:g}杯（熟）"
        elif not label_zh and "cup" in label_en.lower():
            label_zh = f"{amt:g}杯（USDA参考）"
        elif not label_zh and "tbsp" in label_en.lower() or (not label_zh and "tablespoon" in label_en.lower()):
            label_zh = f"{amt:g}大勺（USDA）"
        elif not label_zh and "tsp" in label_en.lower() or (not label_zh and "teaspoon" in label_en.lower()):
            label_zh = f"{amt:g}小勺（USDA）"
        elif not label_zh and re.search(r"\boz\b|\bounce", label_en.lower()):
            label_zh = f"{amt:g}盎司（约{round(float(gw))}g）"
        elif not label_zh:
            continue

        g_val = round(float(gw), 1)
        if g_val == int(g_val):
            g_val = int(g_val)
        portions.append({"label_zh": label_zh, "label_en": label_en[:60], "grams": g_val, "note_zh": "USDA 实测份量"})
        seen_grams.append(float(g_val))

    if not portions:
        portions.append({"label_zh": "1份（100g）", "label_en": "100 g serving", "grams": 100, "note_zh": "标准可食部"})
    return portions


def derive_tags_and_cautions(
    category: str,
    per_100g: dict[str, float | int | None],
    derived: dict[str, Any],
    dri: dict[str, Any],
) -> tuple[list[str], list[str]]:
    tags: list[str] = []
    cautions: list[str] = []

    p = per_100g["protein_g"]
    f = per_100g["fat_g"]
    fib = per_100g["fiber_g"]
    net_c = per_100g["net_carbs_g"]
    sugar = per_100g["sugar_g"]
    kcal = per_100g["kcal"]
    sat = per_100g["saturated_fat_g"]
    chol = per_100g["cholesterol_mg"]
    na = per_100g["sodium_mg"]
    p_dens = derived["protein_per_100kcal"]

    def pct(key: str) -> float:
        v = per_100g[key]
        ref = dri[key]["adult_ref"]
        if v is None or not ref:
            return 0.0
        return v / ref

    # Skip spamming 100g-based nutrient tags on herbs/spices & oils (except Omega-3/Vit E/A/D on oils).
    if category == "herbs_spices":
        cautions.append("按调味用量计")
        return tags, cautions

    if category == "oils_fats":
        if (per_100g["omega3_g"] or 0) >= 5.0:
            tags.append("富含Omega-3")
        if (per_100g["vit_e_mg"] or 0) >= 10.0:
            tags.append("富含维E")
        if (per_100g["vit_d_ug"] or 0) >= 5.0:
            tags.append("富含维D")
        if (sat or 0) >= 20.0:
            cautions.append("饱和脂肪偏高")
        cautions.append("热量密度高")
        if (per_100g["vit_a_ug"] or 0) > 3000:
            cautions.append("营养极浓缩，注意用量")
        return tags, cautions

    if (p is not None and p >= 15) or (p_dens is not None and p_dens >= 10 and p is not None and p >= 10):
        tags.append("高蛋白")
    if p is not None and p >= 15 and ((f is not None and f <= 5) or (p_dens is not None and p_dens >= 14)):
        tags.append("优质蛋白低脂")
    if fib is not None and fib >= 6:
        tags.append("高膳食纤维")
    if na is not None and na <= 120:
        tags.append("低钠")
    if pct("potassium_mg") >= 0.15:
        tags.append("高钾")
    if pct("magnesium_mg") >= 0.18:
        tags.append("高镁")
    if pct("iron_mg") >= 0.20:
        tags.append("高铁")
    if (per_100g["calcium_mg"] or 0) >= 120 or (category == "eggs_dairy" and (per_100g["calcium_mg"] or 0) >= 100):
        tags.append("高钙")
    if pct("zinc_mg") >= 0.20:
        tags.append("高锌")
    if pct("folate_ug") >= 0.20:
        tags.append("高叶酸")
    if pct("vit_c_mg") >= 0.30:
        tags.append("富含维C")
    if pct("vit_d_ug") >= 0.20:
        tags.append("富含维D")
    if pct("vit_b12_ug") >= 0.30:
        tags.append("富含维B12")
    if pct("vit_a_ug") >= 0.20:
        tags.append("富含维A")
    if pct("vit_e_mg") >= 0.21:
        tags.append("富含维E")
    if pct("vit_k_ug") >= 0.30:
        tags.append("富含维K")
    if (per_100g["omega3_g"] or 0) >= 0.5:
        tags.append("富含Omega-3")
    if pct("selenium_ug") >= 0.30:
        tags.append("富含硒")
    if kcal is not None and kcal <= 40:
        tags.append("低热量")
    if net_c is not None and net_c <= 5 and (p or 0) + (fib or 0) + (per_100g["water_g"] or 0) > 0:
        tags.append("低碳水")

    # Gentle neutral cautions
    if na is not None and na >= 500:
        cautions.append("钠偏高")
    if sat is not None and (sat >= 10 or (sat >= 6 and (f or 0) >= 12)):
        cautions.append("饱和脂肪偏高")
    if chol is not None and chol >= 150:
        cautions.append("含胆固醇参考")
    if kcal is not None and kcal >= 450:
        cautions.append("热量密度高")
    if category == "fruits" and sugar is not None and sugar >= 35:
        cautions.append("天然高糖")
    if (per_100g["vit_a_ug"] or 0) > 3000 or (per_100g["selenium_ug"] or 0) > 200:
        cautions.append("营养极浓缩，注意用量")

    return tags, cautions


def make_pinyin(name_zh: str) -> tuple[str, str]:
    clean = re.sub(r"[（()）/、，,\s\-+%·.]+", "", name_zh)
    syllables = lazy_pinyin(clean, style=Style.NORMAL, errors="ignore")
    syllables = [s.lower() for s in syllables if re.fullmatch(r"[a-zA-Z0-9]+", s)]
    py = " ".join(syllables)
    initials = "".join(s[0] for s in syllables if s)
    return py, initials


def find_latest_raw() -> tuple[Path, str, Path]:
    ff_files = sorted(RAW_DIR.glob("foundation_*.zip"))
    if not ff_files:
        raise FileNotFoundError("No foundation_*.zip found in data/raw/. Run scripts/fetch_usda.py first.")
    ff_zip = ff_files[-1]
    m = re.search(r"foundation_(\d{4}-\d{2}-\d{2})\.zip", ff_zip.name)
    ff_release = m.group(1) if m else "latest"
    sr_zip = RAW_DIR / "sr_legacy_2018-04.zip"
    if not sr_zip.exists():
        raise FileNotFoundError("No sr_legacy_2018-04.zip found in data/raw/. Run scripts/fetch_usda.py first.")
    return ff_zip, ff_release, sr_zip


def main() -> None:
    ff_zip, ff_release, sr_zip = find_latest_raw()
    dri = json.loads(DRI_PATH.read_text(encoding="utf-8"))

    ff_items = load_archive(ff_zip, "FoundationFoods")
    sr_items = load_archive(sr_zip, "SRLegacyFoods")
    ff_by_desc = {norm_desc(x["description"]): x for x in ff_items}
    sr_by_desc = {norm_desc(x["description"]): x for x in sr_items}

    catalog = PLANT_CATALOG + ANIMAL_PANTRY_CATALOG
    foods: list[dict[str, Any]] = []
    used_fdc_ids: set[int] = set()
    used_ids: set[str] = set()
    missing: list[dict[str, Any]] = []
    ff_preferred_fallback_to_sr: list[tuple[str, int, int]] = []

    for entry in catalog:
        ff_cand = None
        for pat in entry["ff"]:
            hit = ff_by_desc.get(norm_desc(pat))
            if hit:
                ff_cand = hit
                break
        sr_cand = None
        for pat in entry["sr"]:
            hit = sr_by_desc.get(norm_desc(pat))
            if hit:
                sr_cand = hit
                break

        if not ff_cand and not sr_cand:
            missing.append(entry)
            continue

        # Completeness-aware preference: prefer Foundation Foods unless it is a partial stub
        # missing >= 6 of our 37 tracked nutrients compared to the identical SR Legacy entry.
        chosen = None
        chosen_source = None
        if ff_cand and sr_cand:
            ff_nut = map_nutrients(ff_cand)
            sr_nut = map_nutrients(sr_cand)
            ff_n = measured_count(ff_nut)
            sr_n = measured_count(sr_nut)
            if ff_n >= 30 or (sr_n - ff_n) <= 5:
                chosen, chosen_source, per_100g = ff_cand, "usda_foundation", ff_nut
            else:
                chosen, chosen_source, per_100g = sr_cand, "usda_sr_legacy", sr_nut
                ff_preferred_fallback_to_sr.append((entry["id"], ff_n, sr_n))
        elif ff_cand:
            chosen, chosen_source, per_100g = ff_cand, "usda_foundation", map_nutrients(ff_cand)
        else:
            chosen, chosen_source, per_100g = sr_cand, "usda_sr_legacy", map_nutrients(sr_cand)

        fdc_id = int(chosen["fdcId"])
        if fdc_id in used_fdc_ids:
            print(f"[warn] Duplicate fdc_id {fdc_id} skipped for {entry['id']}")
            continue
        if entry["id"] in used_ids:
            print(f"[warn] Duplicate id {entry['id']} skipped")
            continue
        used_fdc_ids.add(fdc_id)
        used_ids.add(entry["id"])

        derived = compute_derived(per_100g)
        portions = build_portions(entry, chosen)
        tags, cautions = derive_tags_and_cautions(entry["category"], per_100g, derived, dri)
        py, py_init = make_pinyin(entry["name_zh"])

        foods.append({
            "id": entry["id"],
            "fdc_id": fdc_id,
            "source": chosen_source,
            "name_zh": entry["name_zh"],
            "name_en": re.sub(r"\s+", " ", chosen["description"].replace("\xa0", " ")).strip(),
            "aliases_zh": list(dict.fromkeys(entry["aliases_zh"])),
            "pinyin": py,
            "pinyin_initials": py_init,
            "category": entry["category"],
            "origin": entry["origin"],
            "state": entry["state"],
            "edible_ratio": int(entry["edible_ratio"]),
            "per_100g": per_100g,
            "derived": derived,
            "portions": portions,
            "tags": tags,
            "cautions": cautions,
        })

    # Sort deterministically by category then id.
    cat_order = [
        "vegetables", "fruits", "grains", "legumes", "tubers",
        "meat", "poultry", "seafood", "eggs_dairy", "nuts_seeds",
        "oils_fats", "fungi_algae", "herbs_spices",
    ]
    order_idx = {c: i for i, c in enumerate(cat_order)}
    foods.sort(key=lambda r: (order_idx[r["category"]], r["id"]))

    payload = {
        "schema_version": SCHEMA_VERSION,
        "generated_at": datetime.now(timezone.utc).replace(microsecond=0).isoformat().replace("+00:00", "Z"),
        "sources": [
            {
                "id": "usda_foundation",
                "name": "USDA FoodData Central — Foundation Foods",
                "release": ff_release,
                "license": "CC0-1.0",
            },
            {
                "id": "usda_sr_legacy",
                "name": "USDA FoodData Central — SR Legacy",
                "release": "2018-04",
                "license": "CC0-1.0",
            },
        ],
        "count": len(foods),
        "foods": foods,
    }

    OUT_PRETTY.write_text(json.dumps(payload, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    OUT_MIN.write_text(json.dumps(payload, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")

    src_counts = Counter(f["source"] for f in foods)
    cat_counts = Counter(f["category"] for f in foods)
    print(f"[ok] Built {len(foods)} foods | sources: {dict(src_counts)}")
    print(f"[ok] Chose complete SR Legacy over partial FF stub for {len(ff_preferred_fallback_to_sr)} items")
    for k in cat_order:
        print(f"  {k:14s}: {cat_counts[k]:3d}")
    print(f"[size] foods.json: {OUT_PRETTY.stat().st_size:,} bytes | foods.min.json: {OUT_MIN.stat().st_size:,} bytes")
    if missing:
        print(f"[miss] {len(missing)} catalog entries did not match USDA:")
        for m in missing:
            print(f"  - {m['id']}: ff={m['ff']} sr={m['sr']}")


if __name__ == "__main__":
    main()
