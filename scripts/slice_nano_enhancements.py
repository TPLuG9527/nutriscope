"""Slice 15 Nano Banana 3x3 culinary grids (135 photos) into real-foods/ and purge 23 Tier B traps."""
from __future__ import annotations

import json, sys
from datetime import datetime, timezone
from pathlib import Path
import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(Path(__file__).resolve().parent))
import fetch_real_food_photos as base

BRAIN_COORD = Path(r"C:\Users\admin\.gemini\antigravity\brain\e67c8c7f-cea5-4429-b0bf-646f209a142a")
AUDIT_DIR = Path(r"C:\Users\admin\.gemini\antigravity\brain\32efa886-4810-4d3d-9c91-7843163a8194")
OUT_DIR = ROOT / "apps/client/public/real-foods"
PHOTO_CAT_PATH, MANIFEST_PATH, GAPS_PATH = ROOT / "data/photo-catalog.json", ROOT / "data/photo-manifest.json", ROOT / "data/photo-gaps.json"
WAVE1_COUNT, OUT_SIZE, JPEG_QUALITY = 9, 240, 84

GRIDS: list[tuple[str, list[str]]] = [
    ("culinary_protein_grid_3x3_1797774040127.jpg", ["salmon", "chicken-breast", "tuna", "canned-tuna", "chicken-egg", "duck-egg", "sea-cucumber", "jellyfish", "pork-cartilage"]),
    ("organ_meats_3x3_grid_v2_1797774106216.jpg", ["pork-liver", "pork-kidney", "pork-stomach", "pork-heart", "beef-liver", "chicken-liver", "lamb-liver", "beef-tongue", "beef-tendon"]),
    ("ingredient_grid_3x3_batch_1797774038852.jpg", ["firm-tofu", "frozen-tofu", "fuzhu-yuba", "yellow-soybeans", "cocoa-powder", "konjac-block", "kudzu-starch", "cornstarch", "maple-syrup"]),
    ("fresh_produce_grid_3x3_1797774044404.jpg", ["purple-sweet-potato", "garlic", "garlic-scapes", "garlic-chives", "leeks", "mustard-greens", "cilantro-parsley", "yardlong-beans", "water-chestnut"]),
    ("fruit_grid_3x3_1797774038562.jpg", ["avocado", "pineapple", "mangosteen", "papaya", "passionfruit", "fig", "dried-fig", "coconut-meat", "orange-peel"]),
    ("dry_goods_nuts_3x3_grid_1797774040097.jpg", ["pasta", "whole-wheat-pasta", "sorghum", "peanuts", "pine-nuts", "sesame-seeds", "flaxseeds", "sunflower-butter", "coconut-flakes"]),
    ("culinary_ingredients_grid_3x3_1797774041965.jpg", ["blue-cheese", "cream-cheese", "black-pepper", "cumin-seeds", "anise-seed", "mustard-seeds", "warm-spices", "jicama", "cassava"]),
    ("culinary_ingredients_3x3_grid_1797774050559.jpg", ["udo-stem", "butterbur-buds", "moth-beans", "coriander-seeds", "hyacinth-beans", "fresh-hyacinth-beans", "winged-beans", "pigeon-peas", "irish-moss"]),
    ("seafood_ingredients_3x3_grid_1797774145127.jpg", ["shrimp", "black-tiger-prawn", "sweet-shrimp", "mantis-shrimp", "dried-shrimp", "squid", "abalone", "peanut-flour", "fresh-winged-beans"]),
    ("seafood_grid_3x3_1797774456173.jpg", ["cod-fish", "mackerel", "trout", "sardine", "herring", "halibut", "sea-bass", "scallop", "anchovy"]),
    ("culinary_ingredients_grid_3x3_1797774460538.jpg", ["catfish", "grouper", "chicken-thigh", "lean-pork", "ground-pork", "egg-white", "whey-protein-powder", "olive-oil", "sunflower-oil"]),
    ("chinese_vegetables_3x3_grid_1797774464210.jpg", ["wood-ear-mushroom", "lotus-root", "lily-bulb", "bitter-gourd", "spinach", "garland-chrysanthemum", "water-spinach", "water-bamboo", "taro"]),
    ("culinary_grains_greens_grid_3x3_1797774457833.jpg", ["sweet-potato-leaves", "pea-shoots", "white-rice", "buckwheat", "millet", "barley", "quinoa", "wheat-flour", "wheat-bran"]),
    ("culinary_ingredients_grid_3x3_1797774472830.jpg", ["wheat-germ", "dried-jujube", "fresh-jujube", "chestnuts", "gold-kiwi", "green-kiwi", "longan", "mulberry", "lime"]),
    ("culinary_ingredients_grid_3x3_1797774515199.jpg", ["chia-seeds", "hemp-seeds", "perilla-seeds", "pecans", "macadamia-nuts", "ginkgo-nuts", "turmeric", "hijiki", "cashew-butter"]),
]
PURGE_TO_FALLBACK = [
    "rabbit-meat", "pheasant-meat", "soft-shell-turtle", "radish-sprouts", "dry-yeast", "alfalfa-sprouts",
    "dandelion-greens", "moringa", "quince", "rose-apple", "konjac-powder", "daikon-greens", "pumpkin-leaves",
    "taro-leaves", "turnip-greens", "beet-greens", "bitter-gourd-leaves", "lentil-sprouts", "watermelon-seeds",
    "watermelon-rind", "soy-flour", "roasted-soybeans", "parsnip",
]
TOP_SHOWCASE = [
    "firm-tofu", "silken-tofu", "frozen-tofu", "dried-tofu", "tofu-skin", "fuzhu-yuba", "soy-milk",
    "tempeh", "natto", "edamame", "yellow-soybeans", "lupin-beans", "soybean-sprouts", "mung-bean-sprouts",
    "matcha-powder", "cocoa-powder", "dark-chocolate", "black-coffee", "konjac-block", "konjac-noodles",
    "purple-sweet-potato", "dragon-fruit", "mangosteen", "tremella-fungus", "century-egg", "chicken-breast",
    "salmon", "broccoli", "avocado", "sea-cucumber", "garlic-chives", "garlic-scapes", "shrimp",
    "black-tiger-prawn", "sweet-shrimp",
]


def _div(profile: np.ndarray, lo_f: float, hi_f: float, fallback: int) -> int:
    lo = int(len(profile) * lo_f)
    idx = lo + int(np.argmax(profile[lo : int(len(profile) * hi_f)]))
    return idx if profile[idx] >= 0.70 else fallback


def slice_grid_3x3(gp: Path, keys: list[str]) -> list[tuple[str, int, int, int]]:
    im = Image.open(gp).convert("RGB")
    luma = np.asarray(im, dtype=np.float32).mean(axis=2)
    h, w = luma.shape
    rp, cp = (luma > 245).mean(axis=1), (luma > 245).mean(axis=0)
    ys = [0, _div(rp, 0.28, 0.39, h // 3), _div(rp, 0.61, 0.72, 2 * h // 3), h]
    xs = [0, _div(cp, 0.28, 0.39, w // 3), _div(cp, 0.61, 0.72, 2 * w // 3), w]
    out = []
    for i, pk in enumerate(keys):
        r, c = divmod(i, 3)
        py, px = max(6, int((ys[r + 1] - ys[r]) * 0.022)), max(6, int((xs[c + 1] - xs[c]) * 0.022))
        crop = im.crop((xs[c] + px, ys[r] + py, xs[c + 1] - px, ys[r + 1] - py))
        cw, ch = crop.size; side = min(cw, ch); lx, ty = (cw - side) // 2, (ch - side) // 2
        dest = OUT_DIR / f"{pk}.jpg"
        crop.crop((lx, ty, lx + side, ty + side)).resize((OUT_SIZE, OUT_SIZE), Image.Resampling.LANCZOS).save(dest, format="JPEG", quality=JPEG_QUALITY, optimize=True, progressive=True)
        out.append((pk, cw, ch, dest.stat().st_size))
    return out


def main() -> None:
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    by_key = {x["photo_key"]: x for x in json.loads(PHOTO_CAT_PATH.read_text("utf-8"))["items"]}
    manifest = json.loads(MANIFEST_PATH.read_text("utf-8"))
    items, purge_set, seen, w1, w2 = manifest["items"], set(PURGE_TO_FALLBACK), set(), [], []
    assert len(purge_set) == len(PURGE_TO_FALLBACK), "Duplicate PURGE_TO_FALLBACK keys"

    for gi, (fname, keys) in enumerate(GRIDS):
        gp = BRAIN_COORD / fname
        if not gp.exists(): raise FileNotFoundError(gp)
        wave = 1 if gi < WAVE1_COUNT else 2
        for pk, cw, ch, nb in slice_grid_3x3(gp, keys):
            if pk not in by_key or pk in seen or pk in purge_set: raise ValueError(f"Bad photo_key mapping: {pk}")
            seen.add(pk)
            items[pk] = {"file": f"real-foods/{pk}.jpg", "status": "ok", "source": "nano_banana_enhanced", "wave": wave,
                         "file_title": fname, "page_url": "", "author": "NutriScope Nano Banana Enhancement",
                         "license": "Project-generated (MIT/CC0)", "orig_w": cw, "orig_h": ch, "bytes": nb}
            (w1 if wave == 1 else w2).append(pk)

    for pk in PURGE_TO_FALLBACK:
        if pk not in by_key: raise KeyError(pk)
        fp = OUT_DIR / f"{pk}.jpg"
        if fp.exists(): fp.unlink()
        items[pk] = {"file": None, "status": "fallback_studio", "source": "fallback_studio", "file_title": "",
                     "purged_prev_file_title": items.get(pk, {}).get("file_title", ""), "page_url": "",
                     "author": "Local studio fallback icon", "license": "Project asset", "orig_w": 0, "orig_h": 0, "bytes": 0}

    bad = [k for k in sorted(by_key) if (k not in purge_set and not (OUT_DIR / f"{k}.jpg").exists()) or (k in purge_set and (OUT_DIR / f"{k}.jpg").exists())]
    if bad: raise RuntimeError(f"Disk/manifest mismatch: {bad}")

    final = {k: items[k] for k in sorted(by_key)}
    ok_c, low_c, fb_c = (sum(v.get("status") == s for v in final.values()) for s in ("ok", "low_res", "fallback_studio"))
    nano_c = sum(v.get("source") == "nano_banana_enhanced" for v in final.values())
    disk = [OUT_DIR / f"{k}.jpg" for k in by_key if (OUT_DIR / f"{k}.jpg").exists()]
    ts = datetime.now(timezone.utc).replace(microsecond=0).isoformat().replace("+00:00", "Z")
    manifest.update({"generated_at": ts, "total_keys": len(by_key), "fetched_count": len(disk), "ok_count": ok_c,
                     "low_res_count": low_c, "fallback_studio_count": fb_c, "nano_banana_count": nano_c,
                     "flagged_for_enhancement_count": sum(bool(v.get("flagged_for_enhancement")) for v in final.values()),
                     "gap_count": low_c, "total_bytes": sum(p.stat().st_size for p in disk), "items": final})
    MANIFEST_PATH.write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + "\n", "utf-8")
    gaps = [{"photo_key": k, "label_zh": by_key[k]["label_zh"], "food_count": by_key[k]["food_count"], "status": v.get("status")}
            for k, v in final.items() if v.get("status") != "ok"]
    GAPS_PATH.write_text(json.dumps({"generated_at": ts, "gap_count": low_c, "fallback_studio_count": fb_c, "items": gaps}, ensure_ascii=False, indent=2) + "\n", "utf-8")
    AUDIT_DIR.mkdir(parents=True, exist_ok=True)
    base.render_contact_sheet([(k, by_key[k]["label_zh"]) for k in w1], AUDIT_DIR / "photo-audit-nano-81.png", cols=9, title="NutriScope Step 2 — Wave 1 Nano Banana (81)")
    base.render_contact_sheet([(k, by_key[k]["label_zh"]) for k in w2], AUDIT_DIR / "photo-audit-wave2-54.png", cols=9, title="NutriScope Step 2 — Wave 2 Nano Banana (54)")
    base.render_contact_sheet([(k, by_key[k]["label_zh"]) for k in TOP_SHOWCASE if k in by_key], AUDIT_DIR / "photo-audit-soy-powders-top.png", cols=7, title="NutriScope Step 2 — Final Showcase")
    print(f"[done] {len(disk)}/{len(by_key)} JPEGs ({ok_c} ok, {fb_c} fallback_studio, {low_c} low_res, {nano_c} nano) | {manifest['total_bytes']/1024/1024:.2f} MB")


if __name__ == "__main__":
    main()
