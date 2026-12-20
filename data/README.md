# Whole-Food Nutrition Data (`data/`)

Public-domain (**CC0-1.0**) natural whole-food nutrition database built from the latest official **USDA FoodData Central** downloadable archives, paired with **《中国居民膳食营养素参考摄入量 (DRIs 2023)》** adult reference values.

## Files

| File | Description |
|---|---|
| `foods.json` | Canonical formatted database (schema `1.0.0`, 776 clean natural single-ingredient foods across 13 categories). |
| `foods.min.json` | Minified single-line build of `foods.json` (~984 KB raw / ~150 KB gzipped) for offline client bundling. |
| `dri-china-2023.json` | Flat 37-key adult reference table aligned with DRIs 2023 (18–49岁轻体力活动参考值). |
| `schema.json` | JSON Schema Draft 2020-12 contract validating `foods.json` and `foods.min.json`. |
| `raw/` | Reproducible source cache (`foundation_2026-10-29.zip`, `sr_legacy_2018-04.zip`). Can be gitignored and re-fetched via `scripts/fetch_usda.py`. |

> Note: `data/evidence/` is maintained separately by the evidence curation pipeline.

## Key Data Integrity Principles

1. **Whole foods only**: Strict exclusion of branded products, fast food, restaurant/mixed dishes, pastries/candies, sweetened beverages, baby foods, processed meats/deli, and redundant USDA grade/trim duplicates.
2. **Honest `null` vs `0`**: Unmeasured nutrients remain `null` (never imputed as `0`); `0` appears only when actually measured as zero by USDA.
3. **Completeness-aware deduplication**: Prefers **USDA Foundation Foods (2026-10-29)** when an item has full micronutrient coverage (`>= 30/37` tracked keys or within 5 keys of SR Legacy). Where a newer Foundation Foods entry is a partial stub (e.g., only 22 proximate/mineral values), the single complete canonical **SR Legacy (2018-04)** row is selected instead so every entry maintains single-`fdc_id` provenance with maximum vitamin/mineral/fatty-acid coverage.
4. **Realistic Chinese household portions**: Merges curated Chinese household portions (`1掌心`、`1碗`、`1小把`、`1根`、`1个`、`1汤匙`) with clean converted USDA `foodPortions`.

## Reproducing the Build

Requires Python 3.12+ with `pypinyin` and `jsonschema`:

```powershell
pip install pypinyin jsonschema
python scripts/fetch_usda.py
python scripts/build_foods_db.py
python scripts/validate_data.py
```
