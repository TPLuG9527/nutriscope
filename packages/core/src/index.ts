export { NutritionEngine } from './engine.js';
export { inflateCompactFoodsDataset } from './compact.js';
export type { CompactFoodsDataset, CompactFoodTuple, CompactPortionTuple, CompactDerivedTuple } from './compact.js';
export {
  NUTRIENT_KEYS, FOOD_CATEGORIES, FOOD_ORIGINS, FOOD_STATES, TARGET_AUDIENCES, RANKING_PRESET_IDS, EVIDENCE_CERTAINTIES,
} from './types.js';
export type {
  NutrientKey, FoodCategory, FoodOrigin, FoodState, NutrientGroup, DriRefType, NutrientDirection,
  TargetAudience, EvidenceCertainty, EvidenceLevel, EvidenceCharterPrinciple, EvidencePyramidTier, EvidenceCharter,
  RankingPresetId, DataSourceInfo, FoodPortion, MacroEnergyPct, FoodDerived, FoodItem, FoodsDataset,
  DriEntry, DriDataset, EvidenceTopicSummary, EvidenceIndex, EvidenceMechanism, EvidencePracticalTip,
  EvidenceMyth, EvidenceFoodExample, EvidenceReference, EvidenceTopicDetail, SearchFilters, SearchMatchField,
  SearchFoodHit, SearchFoodsResult, NutrientDetail, PortionUsed, GetFoodDetailOptions, FoodDetailResult,
  RankingPresetDefinition, RankFoodsOptions, RankFoodHit, RankFoodsResult, MealItemInput, MealItemBreakdown,
  UnmeasuredGapEntry, MealEstimateResult, EvidenceFilter, EvidenceSearchHit, DatasetStats,
} from './types.js';
export { RANKING_PRESETS, listRankingPresets, isRankingPresetId } from './presets.js';
export {
  roundTo, roundNutrient, scalePer100g, calcProteinPer100kcal, calcMacroEnergyPct, calcDriPct, buildNutrientDetails, isNutrientKey,
} from './math.js';
