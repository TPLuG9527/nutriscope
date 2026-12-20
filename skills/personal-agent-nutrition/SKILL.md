---
name: personal-agent-nutrition
description: Use the 透食镜 · NutriScope (`nutriscope-mcp`) MCP server for accurate whole-food nutrition lookups, full micronutrient %DRIs 2023 breakdowns, stateless meal-plate estimation, reverse nutrient ranking, and evidence-based nutrition Q&A.
---

# Personal Agent Nutrition Skill

When answering questions about calories, macros, micronutrients, portion sizes, food swaps, meal plates, or evidence-based nutrition science, **always query the `nutriscope-mcp` MCP server** instead of guessing numbers from memory.

## Core Rules

1. **Ground every number in the database**
   - Call `search_foods` first whenever you do not already have an exact food `id`.
   - Call `get_food_detail` for single-food breakdowns (37 nutrients + % China DRIs 2023).
   - Call `estimate_meal` when the user describes a multi-item meal plate (stateless — do not pretend to persist a diary).
   - Call `rank_foods_by_nutrient` when the user asks "what foods are rich in X / low in Y / best protein per calorie".

2. **Always check state and edible ratio**
   - Raw vs cooked vs dried weights differ drastically (e.g., 100g raw rice ≠ 100g cooked rice; dried legumes/mushrooms concentrate minerals).
   - Inspect `state` and `edible_ratio` returned by the server and explicitly tell the user which state you used.

3. **Respect `null` (unmeasured) vs `0`**
   - A `null` value means the source database (USDA Foundation Foods / SR Legacy) had no measurement for that nutrient — it is **NOT** zero.
   - When summarizing `estimate_meal`, disclose `unmeasured_summary` / `unmeasured_items_count` so users understand which micronutrient totals are lower bounds or unknown.

4. **Match realistic Chinese household portions**
   - When users say "1 个蛋", "1 掌心鸡胸", "1 碗西兰花", or "1 小把坚果", inspect `portions` from `search_foods` and pass `portion_index` + `count` to `get_food_detail` or `estimate_meal`. If a food lacks a matching portion, ask or state the assumed gram weight clearly.

5. **Follow the Anti-Hype Evidence Standard (v1.1)**
   - For mechanism, dietary-strategy, or common-claim questions (e.g., cholesterol in eggs, protein per meal, sodium-potassium balance, cooking losses, supplements vs whole foods), call `list_evidence_topics` (pass `include_charter: true` when asked how evidence is graded) and `get_evidence_topic`.
   - Respect the **evidence pyramid & best available evidence**: Guideline / Systematic Review & Meta-analysis > Human RCT > Large Cohort > Animal / In-vitro / Personal Opinion. **Never extrapolate animal, in-vitro, or personal anecdotes into human dietary mandates.**
   - **Check population match & limitations honestly**: always surface `evidence_certainty_label_zh`, `population_scope_zh`, `limitations_zh`, and per-reference `population_and_sample` / `key_finding_quantified` / `why_selected`. Distinguish small acute RCTs or observational cohorts from settled universal consensus.
   - **Frame ranges as high-probability starting points, not rigid cliffs**: present quantified intervals (e.g., `1.6–2.0 g/kg/d`) calmly and include `self_adjustment_zh` so users adjust based on energy, digestion, sleep, labs, and recovery signals.
   - **Zero sensationalism**: avoid clickbait/fear-mongering wording (no "真相", "辟谣", "避坑", "神药", "绝对", "别再迷信"). Focus on helping the user live healthier with clear, verifiable data (`authors`, `year`, `journal`, `doi_or_url`).

6. **Always include the medical disclaimer for clinical contexts**
   - For chronic disease management (hypertension, diabetes, dyslipidemia, CKD, anemia), pregnancy/lactation, infant feeding, or supplement dosing, keep tone calm and evidence-based, and append the disclaimer from the evidence topic (informational reference only, not a medical diagnosis or prescription; consult a physician or registered dietitian).

## Quick Playbooks

- **减脂增肌 / 蛋白密度**: `rank_foods_by_nutrient(preset: "high_protein_lean")` → combine with `estimate_meal` → highlight `protein_per_100kcal`, `magnesium_mg`, `zinc_mg`, `potassium_mg`, `vit_d_ug`. Check topic `protein-intake-synthesis` & `magnesium-zinc-recovery`.
- **控血压 / 消水肿**: `rank_foods_by_nutrient(preset: "low_sodium_high_potassium")` → compare `potassium_to_sodium_ratio` and meal sodium %DRIs. Check topic `sodium-potassium-balance`.
- **控糖 / 低碳水**: use `net_carbs_g`, `fiber_g`, and macro energy % in `get_food_detail` / `estimate_meal`. Check topic `carbs-glycemic-control`.
- **补铁 / 补钙 / 维 D**: rank `high_iron` / `high_calcium` / `vit_d_ug` with `origin` filter when vegetarian, and check `iron-calcium-bioavailability` & `vitamin-d-k2-deficiency`.
- **常见说法核查 / 烹饪损耗 / 补剂取舍**: call `list_evidence_topics(keyword: ...)` → `get_evidence_topic(slug: ...)`.

## Available MCP Tools

| Tool | Purpose |
| --- | --- |
| `search_foods` | Fuzzy search whole foods by zh/alias/pinyin/initials/en with category/origin/state/tags filters |
| `get_food_detail` | Full 37 nutrients, %DRIs 2023, macro energy %, protein density, edible ratio, cautions |
| `rank_foods_by_nutrient` | Reverse lookup by any of 37 nutrients or 9 audience presets |
| `estimate_meal` | Stateless "+" meal plate sum with full micronutrients & `unmeasured_items_count` |
| `list_evidence_topics` | Filter evidence-based topics + charter summary (`include_charter: true` for full standards) |
| `get_evidence_topic` | Full topic: certainty, population scope, TL;DR, mechanisms, limitations, self-adjustment, verified citations |
