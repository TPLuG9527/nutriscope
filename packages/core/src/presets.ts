import type { RankingPresetDefinition, RankingPresetId } from './types.js';

const NO_SPICES = ['herbs_spices'] as const;
const NO_SPICES_OILS = ['herbs_spices', 'oils_fats'] as const;

const PRESET_ROWS: Array<[
  RankingPresetId, string, string, string,
  RankingPresetDefinition['nutrient'],
  RankingPresetDefinition['sort_mode'],
  Partial<RankingPresetDefinition>,
]> = [
  ['high_protein_lean', '高蛋白低脂', 'High Protein Lean', '按每 100 kcal 蛋白质密度（g/100kcal）降序排列，默认蛋白 ≥12g 且热量 ≤260 kcal/100g。', 'protein_g', 'protein_per_100kcal', { min_protein_g: 12, max_kcal: 260, exclude_categories: [...NO_SPICES_OILS] }],
  ['high_magnesium', '高镁食物', 'High Magnesium', '按每 100g 镁含量降序排列（默认排除香料香草）。', 'magnesium_mg', 'nutrient', { exclude_categories: [...NO_SPICES] }],
  ['low_sodium_high_potassium', '低钠高钾', 'Low Sodium High Potassium', '筛选钠 ≤100mg 且钾 ≥250mg/100g 的原型食物，按钾含量降序并附钾钠比参考。', 'potassium_mg', 'nutrient', { max_sodium_mg: 100, min_potassium_mg: 250, exclude_categories: [...NO_SPICES_OILS] }],
  ['high_fiber', '高膳食纤维', 'High Fiber', '按每 100g 膳食纤维降序排列（默认纤维 ≥3g，排除香料香草）。', 'fiber_g', 'nutrient', { min_fiber_g: 3, exclude_categories: [...NO_SPICES] }],
  ['high_omega3', '富含 Omega-3', 'High Omega-3', '按每 100g Omega-3 脂肪酸含量降序排列（默认排除香料香草）。', 'omega3_g', 'nutrient', { exclude_categories: [...NO_SPICES] }],
  ['high_iron', '高铁食物', 'High Iron', '按每 100g 铁含量降序排列（默认排除香料香草）。', 'iron_mg', 'nutrient', { exclude_categories: [...NO_SPICES] }],
  ['high_calcium', '高钙食物', 'High Calcium', '按每 100g 钙含量降序排列（默认排除香料香草）。', 'calcium_mg', 'nutrient', { exclude_categories: [...NO_SPICES] }],
  ['high_folate', '高叶酸食物', 'High Folate', '按每 100g 叶酸含量降序排列（默认排除香料香草）。', 'folate_ug', 'nutrient', { exclude_categories: [...NO_SPICES] }],
  ['high_vit_c', '富含维 C', 'High Vitamin C', '按每 100g 维生素 C 含量降序排列（默认排除香料香草）。', 'vit_c_mg', 'nutrient', { exclude_categories: [...NO_SPICES] }],
];

export const RANKING_PRESETS = (() => {
  const out = {} as Record<RankingPresetId, RankingPresetDefinition>;
  for (const [id, label_zh, label_en, description_zh, nutrient, sort_mode, extra] of PRESET_ROWS) {
    out[id] = { id, label_zh, label_en, description_zh, nutrient, sort_mode, order: 'desc' as const, ...extra };
  }
  return out;
})();

const PRESET_LIST = Object.values(RANKING_PRESETS);

export function listRankingPresets(): RankingPresetDefinition[] { return PRESET_LIST; }
export function isRankingPresetId(value: string): value is RankingPresetId {
  return Object.prototype.hasOwnProperty.call(RANKING_PRESETS, value);
}
