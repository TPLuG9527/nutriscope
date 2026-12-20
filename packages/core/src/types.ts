export const NUTRIENT_KEYS = [
  // Macros & general (9)
  'kcal',
  'kj',
  'protein_g',
  'fat_g',
  'carbs_g',
  'fiber_g',
  'net_carbs_g',
  'sugar_g',
  'water_g',
  // Fatty acids & sterols (6)
  'saturated_fat_g',
  'monounsaturated_fat_g',
  'polyunsaturated_fat_g',
  'omega3_g',
  'omega6_g',
  'cholesterol_mg',
  // Vitamins (12)
  'vit_a_ug',
  'vit_b1_mg',
  'vit_b2_mg',
  'vit_b3_mg',
  'vit_b5_mg',
  'vit_b6_mg',
  'folate_ug',
  'vit_b12_ug',
  'vit_c_mg',
  'vit_d_ug',
  'vit_e_mg',
  'vit_k_ug',
  // Minerals (10)
  'calcium_mg',
  'iron_mg',
  'zinc_mg',
  'magnesium_mg',
  'potassium_mg',
  'sodium_mg',
  'selenium_ug',
  'phosphorus_mg',
  'copper_mg',
  'manganese_mg',
] as const;

export type NutrientKey = (typeof NUTRIENT_KEYS)[number];

export const FOOD_CATEGORIES = [
  'vegetables',
  'fruits',
  'grains',
  'legumes',
  'tubers',
  'meat',
  'poultry',
  'seafood',
  'eggs_dairy',
  'nuts_seeds',
  'oils_fats',
  'fungi_algae',
  'herbs_spices',
] as const;

export type FoodCategory = (typeof FOOD_CATEGORIES)[number];

export const FOOD_ORIGINS = ['plant', 'animal', 'fungi', 'mixed'] as const;
export type FoodOrigin = (typeof FOOD_ORIGINS)[number];

export const FOOD_STATES = ['raw', 'cooked', 'dried'] as const;
export type FoodState = (typeof FOOD_STATES)[number];

export type NutrientGroup = 'macro' | 'fatty_acid' | 'vitamin' | 'mineral' | 'other';
export type DriRefType = 'RNI' | 'AI' | 'PI_NCD' | 'AMDR' | 'CAP';
export type NutrientDirection = 'higher_better' | 'limit' | 'neutral';

export const TARGET_AUDIENCES = [
  'fitness',
  'chronic_risk',
  'longevity_pa',
  'pregnancy_family',
  'plant_lowcarb',
] as const;
export type TargetAudience = (typeof TARGET_AUDIENCES)[number];

export const EVIDENCE_CERTAINTIES = ['high', 'moderate', 'evolving'] as const;
export type EvidenceCertainty = (typeof EVIDENCE_CERTAINTIES)[number];

export type EvidenceLevel =
  | 'Meta-analysis'
  | 'Systematic Review'
  | 'RCT'
  | 'Guideline'
  | 'Cohort';

export const RANKING_PRESET_IDS = [
  'high_protein_lean',
  'high_magnesium',
  'low_sodium_high_potassium',
  'high_fiber',
  'high_omega3',
  'high_iron',
  'high_calcium',
  'high_folate',
  'high_vit_c',
] as const;

export type RankingPresetId = (typeof RANKING_PRESET_IDS)[number];

export interface DataSourceInfo {
  id: string;
  name: string;
  release: string;
  license: string;
}

export interface FoodPortion {
  label_zh: string;
  label_en: string;
  grams: number;
  note_zh: string;
}

export interface MacroEnergyPct {
  carbs: number;
  protein: number;
  fat: number;
}

export interface FoodDerived {
  protein_per_100kcal: number | null;
  macro_energy_pct: MacroEnergyPct;
}

export interface FoodItem {
  id: string;
  fdc_id: number;
  source: 'usda_foundation' | 'usda_sr_legacy' | string;
  name_zh: string;
  name_en: string;
  aliases_zh: string[];
  pinyin: string;
  pinyin_initials: string;
  category: FoodCategory;
  origin: FoodOrigin;
  state: FoodState;
  edible_ratio: number;
  per_100g: Record<NutrientKey, number | null>;
  derived: FoodDerived;
  portions: FoodPortion[];
  tags: string[];
  cautions: string[];
}

export interface FoodsDataset {
  schema_version: string;
  generated_at: string;
  sources: DataSourceInfo[];
  count: number;
  foods: FoodItem[];
}

export interface DriEntry {
  name_zh: string;
  name_en: string;
  unit: string;
  group: NutrientGroup;
  adult_ref: number;
  ref_type: DriRefType;
  ul: number | null;
  direction: NutrientDirection;
}

export type DriDataset = Record<NutrientKey, DriEntry>;

export interface EvidenceCharterPrinciple {
  id: string;
  title_zh: string;
  detail_zh: string;
}

export interface EvidencePyramidTier {
  tier: number;
  level: string;
  label_zh: string;
  note_zh: string;
}

export interface EvidenceCharter {
  schema_version: string;
  updated_at: string;
  title_zh: string;
  summary_zh: string;
  principles: EvidenceCharterPrinciple[];
  evidence_pyramid: EvidencePyramidTier[];
  excluded_as_human_proof_zh: string;
}

export interface EvidenceTopicSummary {
  slug: string;
  title: string;
  subtitle: string;
  target_audiences: TargetAudience[];
  related_nutrients: NutrientKey[];
  related_categories: FoodCategory[];
  tldr: string[];
  read_minutes: number;
  citation_count: number;
  evidence_certainty?: EvidenceCertainty;
  evidence_certainty_label_zh?: string;
  population_scope_zh?: string;
}

export interface EvidenceIndex {
  schema_version: string;
  updated_at: string;
  disclaimer_zh: string;
  topics: EvidenceTopicSummary[];
}

export interface EvidenceMechanism {
  heading: string;
  body: string;
}

export interface EvidencePracticalTip {
  action: string;
  detail: string;
}

export interface EvidenceMyth {
  myth: string;
  reality: string;
}

export interface EvidenceFoodExample {
  name_zh: string;
  why: string;
}

export interface EvidenceReference {
  id: string;
  authors: string;
  year: number;
  title: string;
  journal: string;
  doi_or_url: string;
  evidence_level: EvidenceLevel;
  population_and_sample?: string;
  key_finding_quantified?: string;
  why_selected?: string;
}

export interface EvidenceTopicDetail extends EvidenceTopicSummary {
  mechanisms: EvidenceMechanism[];
  practical_tips: EvidencePracticalTip[];
  myths_busted: EvidenceMyth[];
  food_examples: EvidenceFoodExample[];
  references: EvidenceReference[];
  disclaimer_zh: string;
  limitations_zh?: string[];
  self_adjustment_zh?: string;
}

export interface SearchFilters {
  category?: FoodCategory;
  categories?: FoodCategory[];
  origin?: FoodOrigin;
  state?: FoodState;
  tags?: string[];
  limit?: number;
  offset?: number;
}

export type SearchMatchField =
  | 'id'
  | 'name_zh'
  | 'alias_zh'
  | 'name_en'
  | 'pinyin'
  | 'pinyin_initials'
  | 'multi_token'
  | 'browse';

export interface SearchFoodHit {
  food: FoodItem;
  score: number;
  matched_field: SearchMatchField;
}

export interface SearchFoodsResult {
  query: string;
  total: number;
  count: number;
  results: SearchFoodHit[];
}

export interface NutrientDetail {
  key: NutrientKey;
  name_zh: string;
  name_en: string;
  unit: string;
  group: NutrientGroup;
  value: number | null;
  dri_pct: number | null;
  adult_ref: number;
  ref_type: DriRefType;
  ul: number | null;
  direction: NutrientDirection;
  exceeds_ul: boolean;
  measured_items_count?: number;
  unmeasured_items_count?: number;
  is_partial?: boolean;
}

export interface PortionUsed {
  mode: 'per_100g' | 'grams' | 'portion';
  label_zh: string;
  label_en: string;
  grams: number;
  count: number;
  note_zh?: string;
}

export interface GetFoodDetailOptions {
  grams?: number;
  portionIndex?: number;
  count?: number;
}

export interface FoodDetailResult {
  match_type: 'exact_id' | 'exact_name' | 'exact_alias' | 'exact_en' | 'fuzzy';
  food: FoodItem;
  portion_used: PortionUsed;
  per_100g_nutrients: NutrientDetail[];
  scaled: Record<NutrientKey, number | null>;
  scaled_nutrients: NutrientDetail[];
  derived: {
    net_carbs_g: number | null;
    protein_per_100kcal: number | null;
    macro_energy_pct: MacroEnergyPct;
    per_100g_protein_per_100kcal: number | null;
    per_100g_macro_energy_pct: MacroEnergyPct;
  };
  highlights: NutrientDetail[];
  cautions: string[];
  unmeasured_nutrients: NutrientKey[];
}

export interface RankingPresetDefinition {
  id: RankingPresetId;
  label_zh: string;
  label_en: string;
  description_zh: string;
  nutrient: NutrientKey;
  sort_mode: 'nutrient' | 'protein_per_100kcal' | 'potassium_to_sodium_ratio';
  order: 'desc' | 'asc';
  min_protein_g?: number;
  max_kcal?: number;
  max_sodium_mg?: number;
  min_potassium_mg?: number;
  min_fiber_g?: number;
  exclude_categories?: FoodCategory[];
}

export interface RankFoodsOptions {
  order?: 'desc' | 'asc';
  category?: FoodCategory;
  categories?: FoodCategory[];
  origin?: FoodOrigin;
  state?: FoodState;
  tags?: string[];
  maxKcal?: number;
  minProtein?: number;
  maxFat?: number;
  maxSodium?: number;
  minPotassium?: number;
  minFiber?: number;
  excludeCategories?: FoodCategory[];
  includeHerbsSpices?: boolean;
  excludeZero?: boolean;
  limit?: number;
  offset?: number;
}

export interface RankFoodHit {
  rank: number;
  food: FoodItem;
  value: number;
  metric_value: number;
  metric_label: string;
  unit: string;
  dri_pct: number | null;
  kcal_per_100g: number | null;
  protein_per_100kcal: number | null;
  potassium_to_sodium_ratio: number | null;
}

export interface RankFoodsResult {
  criterion: NutrientKey;
  criterion_name_zh: string;
  criterion_name_en: string;
  unit: string;
  sort_mode: 'nutrient' | 'protein_per_100kcal' | 'potassium_to_sodium_ratio';
  order: 'desc' | 'asc';
  preset?: RankingPresetDefinition;
  dri_ref: DriEntry;
  total_matched: number;
  null_excluded_count: number;
  count: number;
  results: RankFoodHit[];
}

export interface MealItemInput {
  foodId: string;
  grams?: number;
  portionIndex?: number;
  count?: number;
}

export interface MealItemBreakdown {
  food_id: string;
  name_zh: string;
  name_en: string;
  category: FoodCategory;
  origin: FoodOrigin;
  state: FoodState;
  portion_used: PortionUsed;
  kcal: number | null;
  protein_g: number | null;
  fat_g: number | null;
  carbs_g: number | null;
  fiber_g: number | null;
  net_carbs_g: number | null;
  sodium_mg: number | null;
  potassium_mg: number | null;
  unmeasured_nutrients_count: number;
}

export interface UnmeasuredGapEntry {
  key: NutrientKey;
  name_zh: string;
  unmeasured_items_count: number;
  measured_items_count: number;
  total_items: number;
  is_completely_unmeasured: boolean;
}

export interface MealEstimateResult {
  item_count: number;
  total_grams: number;
  items: MealItemBreakdown[];
  unresolved_items: MealItemInput[];
  totals: Record<NutrientKey, number | null>;
  nutrients: NutrientDetail[];
  total_kcal: number | null;
  total_kj: number | null;
  total_macros: {
    protein_g: number | null;
    fat_g: number | null;
    carbs_g: number | null;
    fiber_g: number | null;
    net_carbs_g: number | null;
    sugar_g: number | null;
  };
  macro_energy_pct: MacroEnergyPct;
  protein_per_100kcal: number | null;
  highlights: NutrientDetail[];
  cautions: string[];
  unmeasured_summary: {
    nutrients_with_gaps_count: number;
    nutrients_with_gaps: UnmeasuredGapEntry[];
    note_zh: string;
  };
}

export interface EvidenceFilter {
  audience?: TargetAudience;
  nutrient?: NutrientKey;
  category?: FoodCategory;
  keyword?: string;
}

export interface EvidenceSearchHit {
  topic: EvidenceTopicSummary;
  score: number;
}

export interface DatasetStats {
  total_foods: number;
  by_category: Record<string, number>;
  by_origin: Record<string, number>;
  by_state: Record<string, number>;
  by_source: Record<string, number>;
  nutrient_coverage_pct: Record<NutrientKey, number>;
  evidence_topics_count: number;
  evidence_details_loaded_count: number;
}
