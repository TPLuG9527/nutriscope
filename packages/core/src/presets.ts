import type { RankingPresetDefinition, RankingPresetId } from './types.js';

export const RANKING_PRESETS: Record<RankingPresetId, RankingPresetDefinition> = {
  high_protein_lean: {
    id: 'high_protein_lean',
    label_zh: '高蛋白低脂',
    label_en: 'High Protein Lean',
    description_zh: '按每 100 kcal 蛋白质密度（g/100kcal）降序排列，默认蛋白 ≥12g 且热量 ≤260 kcal/100g。',
    nutrient: 'protein_g',
    sort_mode: 'protein_per_100kcal',
    order: 'desc',
    min_protein_g: 12,
    max_kcal: 260,
    exclude_categories: ['herbs_spices', 'oils_fats'],
  },
  high_magnesium: {
    id: 'high_magnesium',
    label_zh: '高镁食物',
    label_en: 'High Magnesium',
    description_zh: '按每 100g 镁含量降序排列（默认排除香料香草）。',
    nutrient: 'magnesium_mg',
    sort_mode: 'nutrient',
    order: 'desc',
    exclude_categories: ['herbs_spices'],
  },
  low_sodium_high_potassium: {
    id: 'low_sodium_high_potassium',
    label_zh: '低钠高钾',
    label_en: 'Low Sodium High Potassium',
    description_zh: '筛选钠 ≤100mg 且钾 ≥250mg/100g 的原型食物，按钾含量降序并附钾钠比参考。',
    nutrient: 'potassium_mg',
    sort_mode: 'nutrient',
    order: 'desc',
    max_sodium_mg: 100,
    min_potassium_mg: 250,
    exclude_categories: ['herbs_spices', 'oils_fats'],
  },
  high_fiber: {
    id: 'high_fiber',
    label_zh: '高膳食纤维',
    label_en: 'High Fiber',
    description_zh: '按每 100g 膳食纤维降序排列（默认纤维 ≥3g，排除香料香草）。',
    nutrient: 'fiber_g',
    sort_mode: 'nutrient',
    order: 'desc',
    min_fiber_g: 3,
    exclude_categories: ['herbs_spices'],
  },
  high_omega3: {
    id: 'high_omega3',
    label_zh: '富含 Omega-3',
    label_en: 'High Omega-3',
    description_zh: '按每 100g Omega-3 脂肪酸含量降序排列（默认排除香料香草）。',
    nutrient: 'omega3_g',
    sort_mode: 'nutrient',
    order: 'desc',
    exclude_categories: ['herbs_spices'],
  },
  high_iron: {
    id: 'high_iron',
    label_zh: '高铁食物',
    label_en: 'High Iron',
    description_zh: '按每 100g 铁含量降序排列（默认排除香料香草）。',
    nutrient: 'iron_mg',
    sort_mode: 'nutrient',
    order: 'desc',
    exclude_categories: ['herbs_spices'],
  },
  high_calcium: {
    id: 'high_calcium',
    label_zh: '高钙食物',
    label_en: 'High Calcium',
    description_zh: '按每 100g 钙含量降序排列（默认排除香料香草）。',
    nutrient: 'calcium_mg',
    sort_mode: 'nutrient',
    order: 'desc',
    exclude_categories: ['herbs_spices'],
  },
  high_folate: {
    id: 'high_folate',
    label_zh: '高叶酸食物',
    label_en: 'High Folate',
    description_zh: '按每 100g 叶酸含量降序排列（默认排除香料香草）。',
    nutrient: 'folate_ug',
    sort_mode: 'nutrient',
    order: 'desc',
    exclude_categories: ['herbs_spices'],
  },
  high_vit_c: {
    id: 'high_vit_c',
    label_zh: '富含维 C',
    label_en: 'High Vitamin C',
    description_zh: '按每 100g 维生素 C 含量降序排列（默认排除香料香草）。',
    nutrient: 'vit_c_mg',
    sort_mode: 'nutrient',
    order: 'desc',
    exclude_categories: ['herbs_spices'],
  },
};

export function listRankingPresets(): RankingPresetDefinition[] {
  return Object.values(RANKING_PRESETS);
}

export function isRankingPresetId(value: string): value is RankingPresetId {
  return Object.prototype.hasOwnProperty.call(RANKING_PRESETS, value);
}
