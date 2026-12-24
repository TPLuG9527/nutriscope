"""Exhaustive formal invariant prover for data/ (I1-I10) -> data/invariants-report.json."""
from __future__ import annotations

import gzip, json, math, re, sys
from collections import Counter
from datetime import datetime, timezone
from pathlib import Path
from typing import Any
from jsonschema import Draft202012Validator
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
DATA, REAL_DIR, REPORT_PATH = ROOT / "data", ROOT / "apps/client/public/real-foods", ROOT / "data/invariants-report.json"
EXPECTED_KEYS = [
    "kcal", "kj", "protein_g", "fat_g", "carbs_g", "fiber_g", "net_carbs_g", "sugar_g", "water_g",
    "saturated_fat_g", "monounsaturated_fat_g", "polyunsaturated_fat_g", "omega3_g", "omega6_g", "cholesterol_mg",
    "vit_a_ug", "vit_b1_mg", "vit_b2_mg", "vit_b3_mg", "vit_b5_mg", "vit_b6_mg", "folate_ug", "vit_b12_ug",
    "vit_c_mg", "vit_d_ug", "vit_e_mg", "vit_k_ug", "calcium_mg", "iron_mg", "zinc_mg", "magnesium_mg",
    "potassium_mg", "sodium_mg", "selenium_ug", "phosphorus_mg", "copper_mg", "manganese_mg",
]
ALLOWED_GROUPS = {"macro", "fatty_acid", "vitamin", "mineral", "other"}
ALLOWED_REF_TYPES = {"RNI", "AI", "PI_NCD", "AMDR", "CAP"}
ALLOWED_DIRS = {"higher_better", "limit", "neutral"}
ALLOWED_SHARED_CATS = {frozenset({"vegetables", "tubers"})}
CJK_RE = re.compile(r"[\u4e00-\u9fff]")
MUST_DIFFER = [
    ("tofu-firm", "tempeh-raw"), ("tofu-firm", "natto"), ("tofu-firm", "edamame-raw"), ("tofu-firm", "fuzhu-yuba-dried"),
    ("tofu-firm", "tofu-soft"), ("tofu-firm", "lupin-cooked"), ("soybean-sprouts-raw", "bok-choy-raw"),
    ("soybean-sprouts-raw", "mung-bean-sprouts-raw"), ("soybean-sprouts-raw", "soybean-raw"),
    ("matcha-powder", "sencha-tea-leaves"), ("cocoa-powder-unsweetened", "dark-chocolate-100"),
    ("tahini", "sesame-whole-dried"), ("tahini", "oil-sesame"), ("peanut-butter-unsalted", "peanut-raw"),
    ("peanut-butter-unsalted", "oil-peanut"), ("konjac-block", "konjac-noodles"), ("konjac-block", "konjac-powder"),
    ("tremella-dried", "wood-ear-dried"), ("pineapple-raw", "apple-raw-with-skin"), ("mangosteen-raw", "mango-raw"),
    ("custard-apple-raw", "apple-raw-with-skin"), ("sugar-apple-raw", "apple-raw-with-skin"),
    ("rose-apple-raw", "apple-raw-with-skin"), ("crabapple-raw", "apple-raw-with-skin"),
    ("prickly-pear-raw", "pear-raw"), ("guava-strawberry-raw", "strawberry-raw"), ("squid-raw", "cuttlefish-raw"),
    ("clam-raw", "mussel-raw"), ("duck-meat-raw", "goose-meat-raw"), ("duck-meat-raw", "ostrich-raw"),
    ("sardine-jp-raw", "mackerel-atlantic-raw"), ("cornstarch", "cornmeal-whole-yellow"), ("oil-teaseed", "oil-canola"),
    ("shrimp-raw", "black-tiger-prawn-jp-raw"), ("shrimp-raw", "sweet-shrimp-jp-raw"),
    ("black-tiger-prawn-jp-raw", "sweet-shrimp-jp-raw"),
]


def inflate_compact(c: dict[str, Any]) -> dict[str, Any]:
    nk, cats, oris, sts, sids = c["nutrient_keys"], c["categories"], c["origins"], c["states"], c["source_ids"]
    foods = [{
        "id": t[0], "fdc_id": t[1], "source": sids[t[2]], "name_zh": t[3], "name_en": t[4], "aliases_zh": t[5],
        "pinyin": t[6], "pinyin_initials": t[7], "category": cats[t[8]], "origin": oris[t[9]], "state": sts[t[10]],
        "edible_ratio": t[11], "per_100g": {nk[i]: t[12][i] for i in range(len(nk))},
        "derived": {"protein_per_100kcal": t[13][0], "macro_energy_pct": {"carbs": t[13][1], "protein": t[13][2], "fat": t[13][3]}},
        "portions": [{"label_zh": p[0], "label_en": p[1], "grams": p[2], "note_zh": p[3]} for p in t[14]],
        "tags": t[15], "cautions": t[16], "photo_key": t[17],
    } for t in c["foods"]]
    return {"schema_version": c["schema_version"], "generated_at": c["generated_at"], "sources": c["sources"], "count": c["count"], "foods": foods}


_fin = lambda v: isinstance(v, (int, float)) and not isinstance(v, bool) and math.isfinite(v)
_ce = lambda f, **kw: {"id": f["id"], "source": f["source"], "category": f["category"], "name_zh": f["name_zh"], **kw}


def run_proofs(write_report: bool = True, print_summary: bool = True) -> dict[str, Any]:
    schema = json.loads((DATA / "schema.json").read_text("utf-8"))
    dri = json.loads((DATA / "dri-china-2023.json").read_text("utf-8"))
    ds = json.loads((DATA / "foods.json").read_text("utf-8"))
    min_p = DATA / "foods.min.json"
    ds_min = json.loads(min_p.read_text("utf-8")) if min_p.exists() else None
    compact_raw = (DATA / "foods.compact.json").read_bytes()
    compact = json.loads(compact_raw.decode("utf-8"))
    photo_cat = json.loads((DATA / "photo-catalog.json").read_text("utf-8"))
    photo_man = json.loads((DATA / "photo-manifest.json").read_text("utf-8"))
    foods, n = ds["foods"], len(ds["foods"])
    by_id = {f["id"]: f for f in foods}
    hard: list[str] = [f"Schema {list(e.path)}: {e.message}" for e in sorted(Draft202012Validator(schema).iter_errors(ds), key=lambda e: list(e.path))[:30]]
    if ds.get("count") != n: hard.append(f"Top-level count {ds.get('count')} != {n}")
    if ds_min is not None and ds_min != ds: hard.append("foods.min.json != foods.json")

    seen_ids, seen_fdc = set(), set()
    i1_out, i1_max, i1_id, i1_chk, i1_gt10_out = [], 0.0, "", 0, 0
    i2_20, i2_30, i2_net30, i2_max, i2_chk = [], [], [], 0.0, 0
    i3_viol, i3_max, i3_id, i3_chk = [], 0.0, "", 0
    i4_net, i4_fb, i4_sg, i4_cn, i4_cf, i4_cs = [], [], [], 0, 0, 0
    i5_fa, i5_om, i5_cf, i5_co = [], [], 0, 0
    i6_viol, i7_viol = [], []
    cat_cnt, src_cnt, null_cnt, zero_cnt = Counter(), Counter(), Counter(), Counter()

    for f in foods:
        fid, p, d = f["id"], f["per_100g"], f["derived"]
        if fid in seen_ids or f["fdc_id"] in seen_fdc: hard.append(f"Duplicate id/fdc: {fid}/{f['fdc_id']}")
        seen_ids.add(fid); seen_fdc.add(f["fdc_id"])
        cat_cnt[f["category"]] += 1; src_cnt[f["source"]] += 1
        if not CJK_RE.search(f["name_zh"]): hard.append(f"{fid}: name_zh lacks CJK")
        if not f["pinyin"] or not f["pinyin_initials"]: hard.append(f"{fid}: missing pinyin")
        if p["kcal"] is None or p["kcal"] > 950: hard.append(f"{fid}: bad kcal={p['kcal']}")
        for k in EXPECTED_KEYS:
            if p[k] is None: null_cnt[k] += 1
            elif p[k] == 0: zero_cnt[k] += 1

        # I1: Thermodynamic kJ vs kcal * 4.184
        if p["kcal"] is not None and p["kj"] is not None:
            i1_chk += 1; exp = p["kcal"] * 4.184; rel = abs(p["kj"] - exp) / max(exp, 1.0)
            if rel > i1_max: i1_max, i1_id = rel, fid
            if rel > 0.05:
                i1_out.append(_ce(f, kcal=p["kcal"], kj=p["kj"], expected_kj=round(exp, 1), rel_err=round(rel, 4)))
                if p["kcal"] > 10: i1_gt10_out += 1

        # I2: Atwater energy bounds (4/9/4 and 4/9/4/2 net+fiber)
        k, pr, ft, cb, fb, nc = p["kcal"], p["protein_g"], p["fat_g"], p["carbs_g"], p["fiber_g"], p["net_carbs_g"]
        if None not in (k, pr, ft, cb):
            i2_chk += 1
            e494 = 4 * pr + 9 * ft + 4 * cb
            enet = 4 * pr + 9 * ft + 4 * (nc if nc is not None else cb) + 2 * (fb or 0.0)
            if k >= 20 or e494 >= 20:
                r494, rnet = abs(k - e494) / max(k, e494, 1.0), abs(k - enet) / max(k, enet, 1.0)
                i2_max = max(i2_max, r494)
                if r494 > 0.20:
                    rec = _ce(f, kcal=k, est_494=round(e494, 1), est_net_fiber=round(enet, 1), protein_g=pr, fat_g=ft, carbs_g=cb, fiber_g=fb, rel_err_494=round(r494, 4), rel_err_net=round(rnet, 4))
                    i2_20.append(rec)
                    if r494 > 0.30: i2_30.append(rec)
                if rnet > 0.30:
                    i2_net30.append(_ce(f, kcal=k, est_494=round(e494, 1), est_net_fiber=round(enet, 1), protein_g=pr, fat_g=ft, carbs_g=cb, fiber_g=fb, rel_err_net=round(rnet, 4)))

        # I3: Mass conservation <= 105.0g
        mvals = [p["water_g"], pr, ft, cb]
        if any(v is not None for v in mvals):
            i3_chk += 1; tot = sum(v or 0.0 for v in mvals)
            if tot > i3_max: i3_max, i3_id = tot, fid
            if tot > 105.0: i3_viol.append(_ce(f, total_g=round(tot, 2), water_g=p["water_g"], protein_g=pr, fat_g=ft, carbs_g=cb))

        # I4: Carbohydrate monotonicity
        if cb is not None and fb is not None:
            i4_cf += 1
            if nc is not None:
                i4_cn += 1; exp_nc = max(0.0, round(cb - fb, 2))
                if abs(nc - exp_nc) > 0.05: i4_net.append(_ce(f, carbs_g=cb, fiber_g=fb, net_carbs_g=nc, expected=exp_nc)); hard.append(f"I4 net_carbs {fid}")
            if fb > cb + 0.5: i4_fb.append(_ce(f, carbs_g=cb, fiber_g=fb, diff=round(fb - cb, 2)))
        if cb is not None and p["sugar_g"] is not None:
            i4_cs += 1
            if p["sugar_g"] > cb + 0.5: i4_sg.append(_ce(f, carbs_g=cb, sugar_g=p["sugar_g"], diff=round(p["sugar_g"] - cb, 2)))

        # I5: Fatty acid monotonicity
        sat, mono, poly, o3, o6 = p["saturated_fat_g"], p["monounsaturated_fat_g"], p["polyunsaturated_fat_g"], p["omega3_g"], p["omega6_g"]
        if ft is not None and any(v is not None for v in (sat, mono, poly)):
            i5_cf += 1; fsum = (sat or 0.0) + (mono or 0.0) + (poly or 0.0)
            if fsum > ft + 0.5: i5_fa.append(_ce(f, fat_g=ft, fa_sum=round(fsum, 3), diff=round(fsum - ft, 3)))
        if poly is not None and any(v is not None for v in (o3, o6)):
            i5_co += 1; osum = (o3 or 0.0) + (o6 or 0.0)
            if osum > poly + 0.2: i5_om.append(_ce(f, poly=poly, omega_sum=round(osum, 3), diff=round(osum - poly, 3)))

        # I6: Derived metric consistency
        p100k, pcts = d["protein_per_100kcal"], d["macro_energy_pct"]
        if p100k is not None and not _fin(p100k): i6_viol.append(_ce(f, issue="non_finite_p100k"))
        for mk in ("carbs", "protein", "fat"):
            if not _fin(pcts[mk]): i6_viol.append(_ce(f, issue=f"non_finite_pct_{mk}"))
        if k and k > 0 and pr is not None:
            if p100k is None or abs(p100k - round(pr / k * 100.0, 2)) > 0.15: i6_viol.append(_ce(f, issue="p100k_mismatch", got=p100k))
        elif (not k or k <= 0) and p100k is not None: i6_viol.append(_ce(f, issue="p100k_nonzero_at_0kcal"))
        ec, ep, ef = 4.0 * (cb or 0.0), 4.0 * (pr or 0.0), 9.0 * (ft or 0.0)
        te, ps = ec + ep + ef, pcts["carbs"] + pcts["protein"] + pcts["fat"]
        if te > 0:
            if abs(ps - 100.0) > 0.5: i6_viol.append(_ce(f, issue="pct_sum_not_100", psum=round(ps, 2)))
            for mk, ev in (("carbs", ec), ("protein", ep), ("fat", ef)):
                if abs(pcts[mk] - ev / te * 100.0) > 0.5: i6_viol.append(_ce(f, issue=f"pct_{mk}_mismatch"))
        elif ps != 0: i6_viol.append(_ce(f, issue="nonzero_pct_at_0energy"))

        # I7: Edible ratio & portions
        if not isinstance(f["edible_ratio"], int) or not (1 <= f["edible_ratio"] <= 100): i7_viol.append(_ce(f, issue=f"bad_er={f['edible_ratio']}"))
        if not f["portions"]: i7_viol.append(_ce(f, issue="empty_portions"))
        for por in f["portions"]:
            if not _fin(por["grams"]) or not (0 < por["grams"] <= 2000) or not por["label_zh"].strip() or not CJK_RE.search(por["label_zh"]):
                i7_viol.append(_ce(f, issue=f"bad_portion={por}"))

    for v in i6_viol: hard.append(f"I6 {v['id']}: {v['issue']}")
    for v in i7_viol: hard.append(f"I7 {v['id']}: {v['issue']}")

    # I8: DRIs 2023 bijection (CAP allows ul == adult_ref, e.g., saturated_fat_g = 22.2g)
    i8_viol: list[str] = []
    if set(dri) != set(EXPECTED_KEYS) or len(dri) != 37: i8_viol.append("keys_mismatch")
    for k, e in dri.items():
        if any(r not in e for r in ("name_zh", "name_en", "unit", "group", "adult_ref", "ref_type", "ul", "direction")): i8_viol.append(f"{k}:missing_field")
        if e.get("group") not in ALLOWED_GROUPS or e.get("ref_type") not in ALLOWED_REF_TYPES or e.get("direction") not in ALLOWED_DIRS: i8_viol.append(f"{k}:bad_enum")
        ar, ul = e.get("adult_ref"), e.get("ul")
        if not _fin(ar) or ar <= 0: i8_viol.append(f"{k}:bad_adult_ref={ar}")
        if ul is not None and (not _fin(ul) or (ul < ar if e.get("ref_type") == "CAP" else ul <= ar)): i8_viol.append(f"{k}:ul={ul},ref={ar},type={e.get('ref_type')}")
    hard.extend(f"I8 {v}" for v in i8_viol)

    # I9: Photo-key anti-conflation & disk bijection
    i9_viol, cat_map, man_map = [], {x["photo_key"]: x for x in photo_cat["items"]}, photo_man["items"]
    if photo_cat["count"] != len(cat_map): i9_viol.append("catalog_count_mismatch")
    if not {f["photo_key"] for f in foods}.issubset(cat_map): i9_viol.append("unregistered_food_photo_key")
    if set(cat_map) != set(man_map): i9_viol.append("catalog_manifest_mismatch")
    ok_j = fb_c = 0
    for pk, meta in man_map.items():
        fp, st = REAL_DIR / f"{pk}.jpg", meta.get("status")
        if st == "ok":
            if not fp.exists(): i9_viol.append(f"missing_ok:{pk}")
            else:
                try:
                    with Image.open(fp) as im:
                        if im.size != (240, 240) or im.format != "JPEG": i9_viol.append(f"bad_geom:{pk}")
                        else: ok_j += 1
                except Exception as exc: i9_viol.append(f"corrupt:{pk}:{exc}")
        elif st == "fallback_studio":
            fb_c += 1
            if fp.exists(): i9_viol.append(f"stale_fb:{pk}")
        else: i9_viol.append(f"bad_status:{pk}={st}")
    if extra := sorted({p.stem for p in REAL_DIR.glob("*.jpg")} - set(cat_map)): i9_viol.append(f"orphan_jpgs:{extra}")
    pk_cats: dict[str, set[str]] = {}
    for f in foods: pk_cats.setdefault(f["photo_key"], set()).add(f["category"])
    for pk, cs in sorted(pk_cats.items()):
        if len(cs) > 1 and frozenset(cs) not in ALLOWED_SHARED_CATS: i9_viol.append(f"cross_cat:{pk}:{sorted(cs)}")
    for a, b in MUST_DIFFER:
        if a in by_id and b in by_id and by_id[a]["photo_key"] == by_id[b]["photo_key"]: i9_viol.append(f"conflation:{a}=={b}")
    hard.extend(f"I9 {v}" for v in i9_viol)

    # I10: Compact lossless bijection
    i10_ok = inflate_compact(compact) == ds
    if not i10_ok: hard.append("I10 compact_mismatch")

    invariants = {
        "I1_thermodynamic_kj_kcal": {"pass": i1_gt10_out == 0, "checked": i1_chk, "max_rel_error_all": round(i1_max, 5), "max_rel_error_food": i1_id, "outliers_gt_5pct_kcal_gt_10": i1_gt10_out, "outlier_count_all": len(i1_out), "counterexamples": i1_out},
        "I2_atwater_energy_bounds": {"pass": len(i2_30) == 0 and len(i2_net30) == 0, "checked": i2_chk, "max_rel_error_494": round(i2_max, 4), "outliers_494_gt_20pct_count": len(i2_20), "outliers_494_gt_30pct_count": len(i2_30), "outliers_net_fiber_gt_30pct_count": len(i2_net30), "counterexamples_494_gt_30pct": sorted(i2_30, key=lambda x: -x["rel_err_494"]), "counterexamples_net_fiber_gt_30pct": sorted(i2_net30, key=lambda x: -x["rel_err_net"])},
        "I3_mass_conservation_105g": {"pass": not i3_viol, "checked": i3_chk, "max_total_g": round(i3_max, 2), "max_total_food": i3_id, "violation_count": len(i3_viol), "counterexamples": i3_viol},
        "I4_carbohydrate_monotonicity": {"pass": not i4_net and not i4_fb and not i4_sg, "checked_net_carbs": i4_cn, "checked_fiber": i4_cf, "checked_sugar": i4_cs, "net_carbs_formula_violations": i4_net, "fiber_gt_carbs_plus_0_5_count": len(i4_fb), "fiber_gt_carbs_plus_0_5": sorted(i4_fb, key=lambda x: -x["diff"]), "sugar_gt_carbs_plus_0_5_count": len(i4_sg), "sugar_gt_carbs_plus_0_5": sorted(i4_sg, key=lambda x: -x["diff"])},
        "I5_fatty_acid_monotonicity": {"pass": not i5_fa and not i5_om, "checked_fa_sum": i5_cf, "checked_omega_sum": i5_co, "fa_sum_gt_fat_plus_0_5_count": len(i5_fa), "omega_sum_gt_poly_plus_0_2_count": len(i5_om), "fa_sum_gt_fat_plus_0_5": i5_fa, "omega_sum_gt_poly_plus_0_2": i5_om},
        "I6_derived_metric_consistency": {"pass": not i6_viol, "checked": n, "violation_count": len(i6_viol), "violations": i6_viol},
        "I7_edible_ratio_and_portions": {"pass": not i7_viol, "checked": n, "violation_count": len(i7_viol), "violations": i7_viol},
        "I8_dri_2023_bijection": {"pass": not i8_viol, "keys": len(dri), "violation_count": len(i8_viol), "violations": i8_viol, "note": "CAP nutrients allow ul == adult_ref (saturated_fat_g = 22.2g)"},
        "I9_photo_key_and_disk_bijection": {"pass": not i9_viol, "catalog_keys": len(cat_map), "verified_240x240_jpegs": ok_j, "fallback_studio_keys": fb_c, "anti_conflation_pairs_checked": len(MUST_DIFFER), "violation_count": len(i9_viol), "violations": i9_viol},
        "I10_compact_lossless_bijection": {"pass": i10_ok, "foods_count": n, "foods_json_bytes": (DATA / "foods.json").stat().st_size, "foods_compact_bytes": len(compact_raw), "foods_compact_gzip9_bytes": len(gzip.compress(compact_raw, 9))},
    }
    report = {
        "generated_at": datetime.now(timezone.utc).replace(microsecond=0).isoformat().replace("+00:00", "Z"),
        "schema_version": ds["schema_version"], "food_count": n, "nutrient_count": len(EXPECTED_KEYS), "photo_key_count": len(cat_map),
        "sources": dict(src_cnt), "categories": dict(cat_cnt.most_common()), "hard_error_count": len(hard), "hard_errors": hard,
        "nutrient_completeness": {k: {"measured": n - null_cnt[k], "zero": zero_cnt[k], "null": null_cnt[k]} for k in EXPECTED_KEYS},
        "invariants": invariants,
    }
    if write_report: REPORT_PATH.write_text(json.dumps(report, ensure_ascii=False, indent=2) + "\n", "utf-8")
    if print_summary:
        print("=" * 72 + f"\nINVARIANTS & VALIDATION | {n} foods | {len(cat_map)} photo_keys | {dict(src_cnt)}")
        for k, v in invariants.items():
            tag = "PASS" if v["pass"] else "COUNTEREX"
            extra = (f"kcal>10 err>5%={v['outliers_gt_5pct_kcal_gt_10']}, low-kcal rounding={v['outlier_count_all']}" if k.startswith("I1_")
                     else f"494>20%={v['outliers_494_gt_20pct_count']}, 494>30%={v['outliers_494_gt_30pct_count']}, net+fb>30%={v['outliers_net_fiber_gt_30pct_count']}" if k.startswith("I2_")
                     else f"max={v['max_total_g']}g ({v['max_total_food']}), viol={v['violation_count']}" if k.startswith("I3_")
                     else f"net_viol={len(v['net_carbs_formula_violations'])}, fb>cb+0.5={v['fiber_gt_carbs_plus_0_5_count']}, sg>cb+0.5={v['sugar_gt_carbs_plus_0_5_count']}" if k.startswith("I4_")
                     else f"ok={v['verified_240x240_jpegs']}, fb={v['fallback_studio_keys']}, pairs={v['anti_conflation_pairs_checked']}, viol={v['violation_count']}" if k.startswith("I9_")
                     else f"compact={v['foods_compact_bytes']/1024:.1f}KB (gz={v['foods_compact_gzip9_bytes']/1024:.1f}KB)" if k.startswith("I10_")
                     else f"viol={v.get('violation_count', v.get('fa_sum_gt_fat_plus_0_5_count', 0))}")
            print(f"  [{tag:9s}] {k:32s} {extra}")
        print("=" * 72 + ("\nFAILED:\n" + "\n".join(f"  - {e}" for e in hard[:20]) if hard else f"\nHARD CHECKS PASSED 100% -> {REPORT_PATH.relative_to(ROOT)}"))
    return report


if __name__ == "__main__":
    sys.exit(1 if run_proofs()["hard_error_count"] else 0)
