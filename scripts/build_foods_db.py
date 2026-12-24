"""Build data/foods.json, foods.min.json, foods.compact.json, and photo-catalog.json.

Sources: USDA Foundation Foods (CC0-1.0), USDA SR Legacy (CC0-1.0), MEXT 8th Rev. 2023 (CC-BY-4.0).
Usage:   python scripts/build_foods_db.py
"""
from __future__ import annotations

import csv, json, re, sys, zipfile
from collections import Counter
from datetime import datetime, timezone
from pathlib import Path
from typing import Any
from pypinyin import Style, lazy_pinyin

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(Path(__file__).resolve().parent))
from catalog_data import MEXT_CATALOG, USDA_CATALOG
from photo_keys import assign_photo_key

RAW_DIR = ROOT / "data" / "raw"
DRI_PATH = ROOT / "data" / "dri-china-2023.json"
OUT_PRETTY = ROOT / "data" / "foods.json"
OUT_MIN = ROOT / "data" / "foods.min.json"
OUT_COMPACT = ROOT / "data" / "foods.compact.json"
OUT_PHOTO_CAT = ROOT / "data" / "photo-catalog.json"
SCHEMA_VERSION = "1.1.0"

NUTRIENT_KEYS = [
    "kcal", "kj", "protein_g", "fat_g", "carbs_g", "fiber_g", "net_carbs_g", "sugar_g", "water_g",
    "saturated_fat_g", "monounsaturated_fat_g", "polyunsaturated_fat_g", "omega3_g", "omega6_g", "cholesterol_mg",
    "vit_a_ug", "vit_b1_mg", "vit_b2_mg", "vit_b3_mg", "vit_b5_mg", "vit_b6_mg", "folate_ug", "vit_b12_ug",
    "vit_c_mg", "vit_d_ug", "vit_e_mg", "vit_k_ug",
    "calcium_mg", "iron_mg", "zinc_mg", "magnesium_mg", "potassium_mg", "sodium_mg", "selenium_ug",
    "phosphorus_mg", "copper_mg", "manganese_mg",
]
CAT_ORDER = [
    "vegetables", "fruits", "grains", "legumes", "tubers", "meat", "poultry",
    "seafood", "eggs_dairy", "nuts_seeds", "oils_fats", "fungi_algae", "herbs_spices", "natural_powders",
]
ORIGINS, STATES = ["plant", "animal", "fungi", "mixed"], ["raw", "cooked", "dried"]
SOURCE_IDS = ["usda_foundation", "usda_sr_legacy", "mext_2020", "cn_fct_public"]
ROUND_DECIMALS = {
    "kcal": 1, "kj": 0, "protein_g": 2, "fat_g": 2, "carbs_g": 2, "fiber_g": 2, "net_carbs_g": 2,
    "sugar_g": 2, "water_g": 1, "saturated_fat_g": 2, "monounsaturated_fat_g": 2, "polyunsaturated_fat_g": 2,
    "omega3_g": 3, "omega6_g": 3, "cholesterol_mg": 1, "vit_a_ug": 1, "vit_b1_mg": 3, "vit_b2_mg": 3,
    "vit_b3_mg": 2, "vit_b5_mg": 3, "vit_b6_mg": 3, "folate_ug": 1, "vit_b12_ug": 2, "vit_c_mg": 1,
    "vit_d_ug": 2, "vit_e_mg": 2, "vit_k_ug": 1, "calcium_mg": 1, "iron_mg": 2, "zinc_mg": 2,
    "magnesium_mg": 1, "potassium_mg": 1, "sodium_mg": 1, "selenium_ug": 1, "phosphorus_mg": 1,
    "copper_mg": 3, "manganese_mg": 3,
}
USDA_MAP: dict[str, list[int]] = {
    "protein_g": [1003], "fat_g": [1004, 1085], "carbs_g": [1005, 1050], "fiber_g": [1079, 2033],
    "sugar_g": [2000, 1063], "water_g": [1051], "saturated_fat_g": [1258], "monounsaturated_fat_g": [1292],
    "polyunsaturated_fat_g": [1293], "cholesterol_mg": [1253], "vit_a_ug": [1106], "vit_b1_mg": [1165],
    "vit_b2_mg": [1166], "vit_b3_mg": [1167], "vit_b5_mg": [1170], "vit_b6_mg": [1175],
    "folate_ug": [1190, 1177, 1187], "vit_b12_ug": [1178], "vit_c_mg": [1162], "vit_e_mg": [1109, 2068],
    "calcium_mg": [1087], "iron_mg": [1089], "zinc_mg": [1095], "magnesium_mg": [1090],
    "potassium_mg": [1092], "sodium_mg": [1093], "selenium_ug": [1103], "phosphorus_mg": [1091],
    "copper_mg": [1098], "manganese_mg": [1101],
}
MEXT_MAP: dict[str, str] = {
    "protein_g": "たんぱく質（g）", "fat_g": "脂質（g）", "carbs_g": "炭水化物（g）", "fiber_g": "食物繊維総量（g）",
    "water_g": "水分（g）", "cholesterol_mg": "コレステロール（mg）", "vit_a_ug": "レチノール活性当量（µg）",
    "vit_b1_mg": "ビタミンB1（mg）", "vit_b2_mg": "ビタミンB2（mg）", "vit_b5_mg": "パントテン酸（mg）",
    "vit_b6_mg": "ビタミンB6（mg）", "folate_ug": "葉酸（µg）", "vit_b12_ug": "ビタミンB12（µg）",
    "vit_c_mg": "ビタミンC（mg）", "vit_d_ug": "ビタミンD（µg）", "vit_e_mg": "α-トコフェロール（mg）",
    "vit_k_ug": "ビタミンK（µg）", "calcium_mg": "カルシウム（mg）", "iron_mg": "鉄（mg）",
    "zinc_mg": "亜鉛（mg）", "magnesium_mg": "マグネシウム（mg）", "potassium_mg": "カリウム（mg）",
    "sodium_mg": "ナトリウム（mg）", "selenium_ug": "セレン（µg）", "phosphorus_mg": "リン（mg）",
    "copper_mg": "銅（mg）", "manganese_mg": "マンガン（mg）",
}
DRI_TAG_RULES = [
    ("potassium_mg", 0.15, "高钾"), ("magnesium_mg", 0.18, "高镁"), ("iron_mg", 0.20, "高铁"),
    ("zinc_mg", 0.20, "高锌"), ("folate_ug", 0.20, "高叶酸"), ("vit_c_mg", 0.30, "富含维C"),
    ("vit_d_ug", 0.20, "富含维D"), ("vit_b12_ug", 0.30, "富含维B12"), ("vit_a_ug", 0.20, "富含维A"),
    ("vit_e_mg", 0.21, "富含维E"), ("vit_k_ug", 0.30, "富含维K"), ("selenium_ug", 0.30, "富含硒"),
]
PORTION_UNIT_ZH = {
    "cup": "杯", "tablespoon": "大勺", "tbsp": "大勺", "teaspoon": "小勺", "tsp": "小勺",
    "slice": "片", "slices": "片", "piece": "块", "medium": "个（中等）", "large": "个（大）",
    "small": "个（小）", "oz": "盎司", "ounce": "盎司", "stalk": "根", "spear": "根",
    "fillet": "块鱼排", "clove": "瓣", "leaf": "片", "bunch": "把", "fruit": "个",
    "egg": "个", "tomatoes": "颗", "patty": "块肉饼", "serving": "份",
}
SKIP_MODIFIERS = ("nlea serving", "racc", "100 g", "100g", "undetermined")
_WS_RE = re.compile(r"\s+")
_JP_WS_RE = re.compile(r"\u3000+")
_PY_CLEAN_RE = re.compile(r"[（()）/、，,\s\-+%·.]+")
_ASCII_RE = re.compile(r"[a-zA-Z0-9]+")
_OZ_RE = re.compile(r"\boz\b|\bounce")


def _norm(text: str) -> str:
    return _WS_RE.sub(" ", (text or "").replace("\xa0", " ")).strip().lower()


def _num_or_int(val: float, dec: int = 1) -> int | float:
    r = round(float(val), dec)
    return int(r) if dec == 0 or r == int(r) else r


def _round_val(key: str, val: float | None) -> float | int | None:
    if val is None:
        return None
    return 0 if val == 0 else _num_or_int(val, ROUND_DECIMALS[key])


def _first(raw: dict[int, float], ids: list[int]) -> float | None:
    return next((raw[i] for i in ids if i in raw), None)


def _energy_pair(kcal: float | None, kj: float | None) -> tuple[float | None, float | None]:
    if kcal is None and kj is not None:
        kcal = kj / 4.184
    if kj is None and kcal is not None:
        kj = kcal * 4.184
    return kcal, kj


def _net_carbs(carbs: float | None, fiber: float | None) -> float | None:
    if carbs is None:
        return None
    if fiber is not None:
        return max(0.0, carbs - fiber)
    return 0.0 if carbs == 0 else None


def map_usda_nutrients(item: dict[str, Any]) -> dict[str, float | int | None]:
    raw: dict[int, float] = {}
    for fn in item.get("foodNutrients", []):
        nid, amt = (fn.get("nutrient") or {}).get("id"), fn.get("amount")
        if nid is None or amt is None:
            continue
        try:
            val = float(amt)
        except (TypeError, ValueError):
            continue
        if val >= 0:
            raw[int(nid)] = val

    kcal, kj = _energy_pair(_first(raw, [1008, 2047, 2048]), _first(raw, [1062]))
    vals: dict[str, float | None] = {k: _first(raw, ids) for k, ids in USDA_MAP.items()}
    vals["kcal"], vals["kj"] = kcal, kj
    vals["net_carbs_g"] = _net_carbs(vals["carbs_g"], vals["fiber_g"])

    n3 = ([raw[1404]] if 1404 in raw else ([raw[1270]] if 1270 in raw and 1321 not in raw else []))
    n3 += [v for pair in ([1278, 2023], [1280, 2024], [1272, 2025]) if (v := _first(raw, pair)) is not None]
    n3 += [raw[nid] for nid in (1405, 1407) if nid in raw]
    vals["omega3_g"] = sum(n3) if n3 else None

    n6 = ([raw[1316]] if 1316 in raw else ([raw[1269]] if 1269 in raw else []))
    n6 += [raw[nid] for nid in (1321, 1313, 1406) if nid in raw]
    if (aa := _first(raw, [1408, 1271])) is not None:
        n6.append(aa)
    vals["omega6_g"] = sum(n6) if n6 else None

    vd = _first(raw, [1114])
    vals["vit_d_ug"] = (raw.get(1111, 0.0) + raw.get(1112, 0.0)) if vd is None and (1111 in raw or 1112 in raw) else vd
    k1, mk4 = raw.get(1185), raw.get(1183)
    vals["vit_k_ug"] = (k1 or 0.0) + (mk4 or 0.0) if (k1 is not None or mk4 is not None) else None
    return {k: _round_val(k, vals.get(k)) for k in NUTRIENT_KEYS}


def parse_mext_num(cell: str | None) -> float | None:
    if not cell:
        return None
    s = cell.strip()
    if s in ("", "-", "*", "†", "Tr", "(Tr)", "tr"):
        return None
    if s.startswith("(") and s.endswith(")"):
        s = s[1:-1].strip()
    if s in ("", "-", "Tr", "tr"):
        return None
    try:
        v = float(s)
    except ValueError:
        return None
    return v if v >= 0 else None


def map_mext_nutrients(row: dict[str, str]) -> dict[str, float | int | None]:
    kcal, kj = _energy_pair(parse_mext_num(row.get("エネルギー（kcal）")), parse_mext_num(row.get("エネルギー（kJ）")))
    vals: dict[str, float | None] = {k: parse_mext_num(row.get(col)) for k, col in MEXT_MAP.items()}
    vals["kcal"], vals["kj"] = kcal, kj
    vals["net_carbs_g"] = _net_carbs(vals["carbs_g"], vals["fiber_g"])
    # Preserve explicit 0 for vit_b3 (avoid `or` swallowing 0)
    nb_eq, nb_raw = parse_mext_num(row.get("ナイアシン当量（mg）")), parse_mext_num(row.get("ナイアシン（mg）"))
    vals["vit_b3_mg"] = nb_eq if nb_eq is not None else nb_raw
    return {k: _round_val(k, vals.get(k)) for k in NUTRIENT_KEYS}


def compute_derived(p: dict[str, float | int | None]) -> dict[str, Any]:
    kcal = p["kcal"]
    p_per = round((p["protein_g"] / kcal) * 100.0, 1) if (kcal and kcal > 0 and p["protein_g"] is not None) else None
    pe, ce, fe = max(0.0, (p["protein_g"] or 0.0) * 4.0), max(0.0, (p["carbs_g"] or 0.0) * 4.0), max(0.0, (p["fat_g"] or 0.0) * 9.0)
    tot = pe + ce + fe
    if tot > 0:
        cp, pp = round(ce / tot * 100.0, 1), round(pe / tot * 100.0, 1)
        fp = round(max(0.0, 100.0 - cp - pp), 1)
    else:
        cp = pp = fp = 0.0
    return {"protein_per_100kcal": p_per, "macro_energy_pct": {"carbs": cp, "protein": pp, "fat": fp}}


def build_portions(entry: dict[str, Any], raw_item: dict[str, Any] | None) -> list[dict[str, Any]]:
    portions: list[dict[str, Any]] = []
    seen_g: list[float] = []
    if entry.get("portion"):
        lz, le, g, note = entry["portion"]
        gv = _num_or_int(g, 1)
        portions.append({"label_zh": lz, "label_en": le, "grams": gv, "note_zh": note})
        seen_g.append(float(gv))
    for fp in sorted((raw_item or {}).get("foodPortions", []), key=lambda x: x.get("sequenceNumber") or 99):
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
        if any(abs(float(gw) - sg) / max(sg, 1.0) < 0.12 for sg in seen_g):
            continue
        unit_en = mu if mu and mu != "undetermined" else mod
        if not unit_en:
            continue
        label_en = (f"{amt:g} {mod}" if mu in ("", "undetermined") else f"{amt:g} {mu} ({mod})") if (mod and mod.lower() not in unit_en.lower()) else f"{amt:g} {unit_en}"
        le_low = label_en.strip().lower()
        zh = next((f"{amt:g}{zv}" for ek, zv in PORTION_UNIT_ZH.items() if le_low in (f"{amt:g} {ek}", f"{amt:g} {ek}s") or re.fullmatch(rf"{amt:g}\s+{re.escape(ek)}s?", le_low)), None)
        if not zh:
            if "cup" in le_low:
                zh = f"{amt:g}杯（" + ("切碎）" if "chopped" in le_low else "切片）" if "sliced" in le_low else "熟）" if "cooked" in le_low else "USDA参考）")
            elif "tbsp" in le_low or "tablespoon" in le_low: zh = f"{amt:g}大勺（USDA）"
            elif "tsp" in le_low or "teaspoon" in le_low: zh = f"{amt:g}小勺（USDA）"
            elif _OZ_RE.search(le_low): zh = f"{amt:g}盎司（约{round(float(gw))}g）"
            else: continue
        gv = _num_or_int(gw, 1)
        portions.append({"label_zh": zh, "label_en": label_en.strip()[:60], "grams": gv, "note_zh": "USDA 实测份量"})
        seen_g.append(float(gv))
    return portions or [{"label_zh": "1份（100g）", "label_en": "100 g serving", "grams": 100, "note_zh": "标准可食部"}]


def derive_tags_and_cautions(fid: str, cat: str, p: dict[str, Any], d: dict[str, Any], dri: dict[str, Any]) -> tuple[list[str], list[str]]:
    tags: list[str] = []
    cautions: list[str] = []
    pct = lambda k: (p[k] / dri[k]["adult_ref"]) if (p[k] is not None and dri[k]["adult_ref"]) else 0.0
    if cat == "herbs_spices":
        return tags, ["按调味用量计"]
    if cat == "natural_powders":
        if any(k in fid for k in ("tea-leaves", "vinegar", "yeast", "sake-kasu", "coffee-instant")):
            return tags, ["按冲泡或调味用量计"]
        if any(k in fid for k in ("tea-brewed", "coffee-brewed", "coffee-decaf")):
            return ["低热量", "低钠", "低碳水"], cautions
        if any(k in fid for k in ("honey", "maple-syrup", "molasses")):
            return tags, ["天然游离糖，控糖限量"]
    if cat == "oils_fats":
        for k, thr, lbl in (("omega3_g", 5.0, "富含Omega-3"), ("vit_e_mg", 10.0, "富含维E"), ("vit_d_ug", 5.0, "富含维D")):
            if (p[k] or 0) >= thr: tags.append(lbl)
        if (p["saturated_fat_g"] or 0) >= 20.0: cautions.append("饱和脂肪偏高")
        cautions.append("热量密度高")
        if (p["vit_a_ug"] or 0) > 3000: cautions.append("营养极浓缩，注意用量")
        return tags, cautions

    pr, fat, fib, nc, sg, kcal, sat, chol, na, pd = (
        p["protein_g"], p["fat_g"], p["fiber_g"], p["net_carbs_g"], p["sugar_g"],
        p["kcal"], p["saturated_fat_g"], p["cholesterol_mg"], p["sodium_mg"], d["protein_per_100kcal"],
    )
    if (pr is not None and pr >= 15) or (pd is not None and pd >= 10 and pr is not None and pr >= 10): tags.append("高蛋白")
    if pr is not None and pr >= 15 and ((fat is not None and fat <= 5) or (pd is not None and pd >= 14)): tags.append("优质蛋白低脂")
    if fib is not None and fib >= 6: tags.append("高膳食纤维")
    if na is not None and na <= 120: tags.append("低钠")
    for k, thr, lbl in DRI_TAG_RULES[:3]:
        if pct(k) >= thr: tags.append(lbl)
    if (p["calcium_mg"] or 0) >= (100 if cat == "eggs_dairy" else 120): tags.append("高钙")
    for k, thr, lbl in DRI_TAG_RULES[3:11]:
        if pct(k) >= thr: tags.append(lbl)
    if (p["omega3_g"] or 0) >= 0.5: tags.append("富含Omega-3")
    if pct("selenium_ug") >= 0.30: tags.append("富含硒")
    if kcal is not None and kcal <= 40: tags.append("低热量")
    if nc is not None and nc <= 5 and (pr or 0) + (fib or 0) + (p["water_g"] or 0) > 0: tags.append("低碳水")

    if na is not None and na >= 500: cautions.append("钠偏高")
    if sat is not None and (sat >= 10 or (sat >= 6 and (fat or 0) >= 12)): cautions.append("饱和脂肪偏高")
    if chol is not None and chol >= 150: cautions.append("含胆固醇参考")
    if kcal is not None and kcal >= 450: cautions.append("热量密度高")
    if cat == "fruits" and sg is not None and sg >= 35: cautions.append("天然高糖")
    if (p["vit_a_ug"] or 0) > 3000 or (p["selenium_ug"] or 0) > 200: cautions.append("营养极浓缩，注意用量")
    return tags, cautions


def _make_pinyin(name_zh: str) -> tuple[str, str]:
    syl = [s.lower() for s in lazy_pinyin(_PY_CLEAN_RE.sub("", name_zh), style=Style.NORMAL, errors="ignore") if _ASCII_RE.fullmatch(s)]
    return " ".join(syl), "".join(s[0] for s in syl if s)


def _load_archive(zip_path: Path, top_key: str) -> dict[str, dict[str, Any]]:
    with zipfile.ZipFile(zip_path) as zf:
        items = json.loads(zf.read(next(n for n in zf.namelist() if n.endswith(".json"))))[top_key]
    return {_norm(x["description"]): x for x in items}


def main() -> None:
    ff_files = sorted(RAW_DIR.glob("foundation_*.zip"))
    sr_zip, mext_csv = RAW_DIR / "sr_legacy_2018-04.zip", RAW_DIR / "mext_2023_8th.csv"
    if not ff_files or not sr_zip.exists() or not mext_csv.exists():
        raise FileNotFoundError("Missing raw datasets under data/raw/. Run scripts/fetch_usda.py first.")
    ff_zip = ff_files[-1]
    ff_release = (m.group(1) if (m := re.search(r"foundation_(\d{4}-\d{2}-\d{2})\.zip", ff_zip.name)) else "latest")
    dri = json.loads(DRI_PATH.read_text("utf-8"))
    ff_by_desc = _load_archive(ff_zip, "FoundationFoods")
    sr_by_desc = _load_archive(sr_zip, "SRLegacyFoods")
    with open(mext_csv, encoding="utf-8-sig") as f:
        mext_by_code = {row["食品番号"].strip(): row for row in csv.DictReader(f)}

    foods, used_fdc, used_ids, missing, photo_acc = [], set(), set(), [], {}

    def register(fid, fdc_id, src, name_zh, name_en, aliases, cat, origin, state, er, p100, portions):
        if fdc_id in used_fdc or fid in used_ids or p100["kcal"] is None:
            return
        used_fdc.add(fdc_id); used_ids.add(fid)
        derived = compute_derived(p100)
        tags, cautions = derive_tags_and_cautions(fid, cat, p100, derived, dri)
        py, py_i = _make_pinyin(name_zh)
        pk, pk_zh, we, wz = assign_photo_key(fid, name_zh, cat)
        slot = photo_acc.setdefault(pk, {"photo_key": pk, "label_zh": pk_zh, "wiki_en": we, "wiki_zh": wz, "commons_query": f"{we} food", "food_count": 0, "sample_ids": []})
        slot["food_count"] += 1
        if len(slot["sample_ids"]) < 4: slot["sample_ids"].append(fid)
        foods.append({
            "id": fid, "fdc_id": fdc_id, "source": src, "photo_key": pk, "name_zh": name_zh, "name_en": name_en,
            "aliases_zh": list(dict.fromkeys(aliases)), "pinyin": py, "pinyin_initials": py_i,
            "category": cat, "origin": origin, "state": state, "edible_ratio": int(er),
            "per_100g": p100, "derived": derived, "portions": portions, "tags": tags, "cautions": cautions,
        })

    ff_fallback = 0
    for e in USDA_CATALOG:
        ff_c = next((ff_by_desc[_norm(x)] for x in e["ff"] if _norm(x) in ff_by_desc), None)
        sr_c = next((sr_by_desc[_norm(x)] for x in e["sr"] if _norm(x) in sr_by_desc), None)
        if not ff_c and not sr_c:
            missing.append(f"USDA:{e['id']}"); continue
        if ff_c and sr_c:
            fn, sn = map_usda_nutrients(ff_c), map_usda_nutrients(sr_c)
            fc, sc = sum(v is not None for v in fn.values()), sum(v is not None for v in sn.values())
            if fc >= 30 or (sc - fc) <= 5: chosen, src, p100 = ff_c, "usda_foundation", fn
            else: chosen, src, p100 = sr_c, "usda_sr_legacy", sn; ff_fallback += 1
        elif ff_c: chosen, src, p100 = ff_c, "usda_foundation", map_usda_nutrients(ff_c)
        else: chosen, src, p100 = sr_c, "usda_sr_legacy", map_usda_nutrients(sr_c)
        register(e["id"], int(chosen["fdcId"]), src, e["name_zh"], _WS_RE.sub(" ", chosen["description"].replace("\xa0", " ")).strip(),
                 e["aliases_zh"], e["category"], e["origin"], e["state"], e["edible_ratio"], p100, build_portions(e, chosen))

    for e in MEXT_CATALOG:
        code = e["mext_code"]
        row = mext_by_code.get(code)
        if not row:
            missing.append(f"MEXT:{e['id']}({code})"); continue
        er = max(1, min(100, round(100 - (parse_mext_num(row.get("廃棄率（%）")) or 0))))
        register(e["id"], 9000000 + int(code), "mext_2020", e["name_zh"], f"[MEXT {code}] {_JP_WS_RE.sub(' ', row['食品名']).strip()}",
                 e["aliases_zh"], e["category"], e["origin"], e["state"], er, map_mext_nutrients(row), build_portions(e, None))

    ci, si, oi, ti = ({v: i for i, v in enumerate(arr)} for arr in (CAT_ORDER, SOURCE_IDS, ORIGINS, STATES))
    foods.sort(key=lambda r: (ci[r["category"]], r["id"]))
    ts = datetime.now(timezone.utc).replace(microsecond=0).isoformat().replace("+00:00", "Z")
    sources = [
        {"id": "usda_foundation", "name": "USDA FoodData Central — Foundation Foods", "release": ff_release, "license": "CC0-1.0"},
        {"id": "usda_sr_legacy", "name": "USDA FoodData Central — SR Legacy", "release": "2018-04", "license": "CC0-1.0"},
        {"id": "mext_2020", "name": "Japan MEXT Standard Tables of Food Composition (8th Rev., 2023 expanded)", "release": "2023-8th-errata-2026-03-27", "license": "CC-BY-4.0"},
    ]
    payload = {"schema_version": SCHEMA_VERSION, "generated_at": ts, "sources": sources, "count": len(foods), "foods": foods}
    compact_foods = [[
        f["id"], f["fdc_id"], si[f["source"]], f["name_zh"], f["name_en"], f["aliases_zh"], f["pinyin"], f["pinyin_initials"],
        ci[f["category"]], oi[f["origin"]], ti[f["state"]], f["edible_ratio"], [f["per_100g"][k] for k in NUTRIENT_KEYS],
        [f["derived"]["protein_per_100kcal"], f["derived"]["macro_energy_pct"]["carbs"], f["derived"]["macro_energy_pct"]["protein"], f["derived"]["macro_energy_pct"]["fat"]],
        [[p["label_zh"], p["label_en"], p["grams"], p["note_zh"]] for p in f["portions"]], f["tags"], f["cautions"], f["photo_key"],
    ] for f in foods]
    compact = {"schema_version": SCHEMA_VERSION, "generated_at": ts, "sources": sources, "count": len(foods),
               "nutrient_keys": NUTRIENT_KEYS, "categories": CAT_ORDER, "origins": ORIGINS, "states": STATES, "source_ids": SOURCE_IDS, "foods": compact_foods}
    photo_cat = {"schema_version": SCHEMA_VERSION, "generated_at": ts, "count": len(photo_acc), "items": [photo_acc[k] for k in sorted(photo_acc)]}

    OUT_PRETTY.write_text(json.dumps(payload, ensure_ascii=False, indent=2) + "\n", "utf-8")
    OUT_MIN.write_text(json.dumps(payload, ensure_ascii=False, separators=(",", ":")), "utf-8")
    OUT_COMPACT.write_text(json.dumps(compact, ensure_ascii=False, separators=(",", ":")), "utf-8")
    OUT_PHOTO_CAT.write_text(json.dumps(photo_cat, ensure_ascii=False, indent=2) + "\n", "utf-8")

    print(f"[ok] Built {len(foods)} foods | {len(photo_acc)} distinct photo_keys | Sources: {dict(Counter(f['source'] for f in foods))} (SR>FF stub: {ff_fallback})")
    print(f"[size] foods.json={OUT_PRETTY.stat().st_size/1024:.1f} KB | min={OUT_MIN.stat().st_size/1024:.1f} KB | compact={OUT_COMPACT.stat().st_size/1024:.1f} KB | photo-cat={OUT_PHOTO_CAT.stat().st_size/1024:.1f} KB")
    if missing:
        print(f"[miss] {len(missing)}: {missing}")


if __name__ == "__main__":
    main()
