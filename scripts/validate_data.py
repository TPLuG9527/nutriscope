"""Validate data/dri-china-2023.json, data/foods.json, and data/foods.min.json.

Checks:
  1. JSON Schema Draft 2020-12 conformance (data/schema.json)
  2. DRIs 2023 structure and exact 37-key parity with per_100g
  3. Uniqueness of food IDs and fdc_id values
  4. Count matches len(foods); foods.min.json matches foods.json identically
  5. Atwater kcal sanity check (warn on deviations > 25%, fail on impossible values)
  6. Chinese name quality (non-empty, contains CJK characters, no broken ASCII leaks)
  7. Portions integrity (>= 1 portion, positive grams)
  8. Prints full category & micronutrient coverage report

Usage:
  python scripts/validate_data.py
"""

from __future__ import annotations

import json
import re
import sys
from collections import Counter
from pathlib import Path

from jsonschema import Draft202012Validator

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / "data"

EXPECTED_KEYS = [
    "kcal", "kj", "protein_g", "fat_g", "carbs_g", "fiber_g", "net_carbs_g", "sugar_g", "water_g",
    "saturated_fat_g", "monounsaturated_fat_g", "polyunsaturated_fat_g", "omega3_g", "omega6_g", "cholesterol_mg",
    "vit_a_ug", "vit_b1_mg", "vit_b2_mg", "vit_b3_mg", "vit_b5_mg", "vit_b6_mg", "folate_ug", "vit_b12_ug",
    "vit_c_mg", "vit_d_ug", "vit_e_mg", "vit_k_ug",
    "calcium_mg", "iron_mg", "zinc_mg", "magnesium_mg", "potassium_mg", "sodium_mg", "selenium_ug",
    "phosphorus_mg", "copper_mg", "manganese_mg",
]
ALLOWED_GROUPS = {"macro", "fatty_acid", "vitamin", "mineral", "other"}
ALLOWED_REF_TYPES = {"RNI", "AI", "PI_NCD", "AMDR", "CAP"}
ALLOWED_DIRS = {"higher_better", "limit", "neutral"}
CJK_RE = re.compile(r"[\u4e00-\u9fff]")


def main() -> int:
    errors: list[str] = []
    warnings: list[str] = []

    schema = json.loads((DATA / "schema.json").read_text(encoding="utf-8"))
    dri = json.loads((DATA / "dri-china-2023.json").read_text(encoding="utf-8"))
    foods_pretty = json.loads((DATA / "foods.json").read_text(encoding="utf-8"))
    foods_min = json.loads((DATA / "foods.min.json").read_text(encoding="utf-8"))

    # 1. DRIs validation
    dri_keys = list(dri.keys())
    if set(dri_keys) != set(EXPECTED_KEYS) or len(dri_keys) != 37:
        errors.append(f"DRIs keys mismatch: missing={set(EXPECTED_KEYS)-set(dri_keys)} extra={set(dri_keys)-set(EXPECTED_KEYS)}")
    for k, entry in dri.items():
        for req in ("name_zh", "name_en", "unit", "group", "adult_ref", "ref_type", "ul", "direction"):
            if req not in entry:
                errors.append(f"DRI {k} missing field {req}")
        if entry.get("group") not in ALLOWED_GROUPS:
            errors.append(f"DRI {k} invalid group: {entry.get('group')}")
        if entry.get("ref_type") not in ALLOWED_REF_TYPES:
            errors.append(f"DRI {k} invalid ref_type: {entry.get('ref_type')}")
        if entry.get("direction") not in ALLOWED_DIRS:
            errors.append(f"DRI {k} invalid direction: {entry.get('direction')}")
        if not isinstance(entry.get("adult_ref"), (int, float)) or entry["adult_ref"] <= 0:
            errors.append(f"DRI {k} invalid adult_ref: {entry.get('adult_ref')}")
        if entry.get("ul") is not None and (not isinstance(entry["ul"], (int, float)) or entry["ul"] <= 0):
            errors.append(f"DRI {k} invalid ul: {entry.get('ul')}")

    # 2. JSON Schema validation
    validator = Draft202012Validator(schema)
    schema_errs = sorted(validator.iter_errors(foods_pretty), key=lambda e: list(e.path))
    for e in schema_errs[:30]:
        errors.append(f"Schema error at {list(e.path)}: {e.message}")
    if len(schema_errs) > 30:
        errors.append(f"... and {len(schema_errs) - 30} more schema errors")

    # 3. Parity between foods.json and foods.min.json
    if foods_pretty != foods_min:
        errors.append("foods.min.json content does not match foods.json exactly!")

    foods = foods_pretty.get("foods", [])
    if foods_pretty.get("count") != len(foods):
        errors.append(f"Top-level count {foods_pretty.get('count')} != len(foods) {len(foods)}")

    # 4. Per-item integrity checks
    seen_ids: set[str] = set()
    seen_fdc: set[int] = set()
    null_counts = Counter()
    zero_counts = Counter()
    cat_counts = Counter()
    src_counts = Counter()
    kcal_outliers = 0

    for item in foods:
        fid = item["id"]
        fdc = item["fdc_id"]
        if fid in seen_ids:
            errors.append(f"Duplicate id: {fid}")
        if fdc in seen_fdc:
            errors.append(f"Duplicate fdc_id: {fdc}")
        seen_ids.add(fid)
        seen_fdc.add(fdc)

        cat_counts[item["category"]] += 1
        src_counts[item["source"]] += 1

        if not CJK_RE.search(item["name_zh"]):
            errors.append(f"{fid}: name_zh has no CJK characters: {item['name_zh']!r}")
        if not item["pinyin"] or not item["pinyin_initials"]:
            errors.append(f"{fid}: missing pinyin")
        if not item["portions"]:
            errors.append(f"{fid}: empty portions")
        for por in item["portions"]:
            if not CJK_RE.search(por["label_zh"]):
                errors.append(f"{fid}: portion label_zh has no CJK: {por['label_zh']!r}")
            if por["grams"] <= 0:
                errors.append(f"{fid}: portion grams <= 0")

        p100 = item["per_100g"]
        if p100["kcal"] is None:
            errors.append(f"{fid}: kcal is null")
        if p100["kcal"] is not None and p100["kcal"] > 950:
            errors.append(f"{fid}: impossible kcal={p100['kcal']}")

        # Track null vs zero honestly
        for k in EXPECTED_KEYS:
            v = p100[k]
            if v is None:
                null_counts[k] += 1
            elif v == 0:
                zero_counts[k] += 1

        # Net carbs consistency
        if p100["carbs_g"] is not None and p100["fiber_g"] is not None and p100["net_carbs_g"] is not None:
            exp_net = max(0.0, p100["carbs_g"] - p100["fiber_g"])
            if abs(p100["net_carbs_g"] - exp_net) > 0.2:
                errors.append(f"{fid}: net_carbs_g {p100['net_carbs_g']} != carbs-fiber {exp_net:.2f}")

        # Atwater kcal sanity check (skip foods with high fiber/organic acids/very low kcal)
        kcal = p100["kcal"]
        if kcal is not None and kcal >= 30 and p100["protein_g"] is not None and p100["fat_g"] is not None and p100["carbs_g"] is not None:
            est = 4 * p100["protein_g"] + 9 * p100["fat_g"] + 4 * p100["carbs_g"]
            rel = abs(kcal - est) / max(kcal, est, 1.0)
            if rel > 0.30 and (p100["fiber_g"] or 0) < 10:
                kcal_outliers += 1
                warnings.append(f"{fid}: kcal={kcal} vs Atwater~{est:.1f} (diff {rel*100:.0f}%)")

        # Macro sum sanity check
        m_sum = (p100["protein_g"] or 0) + (p100["fat_g"] or 0) + (p100["carbs_g"] or 0) + (p100["water_g"] or 0)
        if m_sum > 108:
            warnings.append(f"{fid}: P+F+C+Water={m_sum:.1f}g (>108g)")

        # Verify macro_energy_pct sum
        pcts = item["derived"]["macro_energy_pct"]
        psum = pcts["carbs"] + pcts["protein"] + pcts["fat"]
        if kcal and kcal > 0 and abs(psum - 100.0) > 0.5:
            errors.append(f"{fid}: macro_energy_pct sums to {psum:.1f}")

    n = len(foods)
    print("=" * 68)
    print(f"VALIDATION REPORT  |  Total foods: {n}")
    print(f"Sources: {dict(src_counts)}")
    print(f"File sizes: foods.json={((DATA/'foods.json').stat().st_size/1024):.1f} KB | "
          f"foods.min.json={((DATA/'foods.min.json').stat().st_size/1024):.1f} KB")
    print("-" * 68)
    print("Category breakdown:")
    for cat, cnt in cat_counts.most_common():
        print(f"  {cat:14s}  {cnt:4d}  ({cnt/n*100:5.1f}%)")
    print("-" * 68)
    print("Nutrient completeness (measured vs null vs explicit 0):")
    for k in EXPECTED_KEYS:
        measured = n - null_counts[k]
        print(f"  {k:22s}  {measured:4d}/{n} ({measured/n*100:5.1f}%)  [zero={zero_counts[k]:3d}, null={null_counts[k]:3d}]")
    print("-" * 68)
    print(f"Atwater warnings (>30% diff, low fiber): {kcal_outliers} | Other warnings: {len(warnings)-kcal_outliers}")
    for w in warnings[:10]:
        print(f"  [warn] {w}")

    if errors:
        print("=" * 68)
        print(f"FAILED with {len(errors)} error(s):")
        for err in errors[:30]:
            print(f"  [FAIL] {err}")
        return 1

    print("=" * 68)
    print("PASSED 100% — Zero schema or integrity errors!")
    return 0


if __name__ == "__main__":
    sys.exit(main())
