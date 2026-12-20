import {
  buildNutrientDetails,
  calcMacroEnergyPct,
  calcProteinPer100kcal,
  isNutrientKey,
  roundNutrient,
  roundTo,
  scalePer100g,
} from './math.js';
import { isRankingPresetId, listRankingPresets, RANKING_PRESETS } from './presets.js';
import { indexFood, normalizeQuery, scoreFoodMatch } from './search.js';
import type { IndexedFood } from './search.js';
import { NUTRIENT_KEYS } from './types.js';
import type {
  DatasetStats,
  DriDataset,
  EvidenceCharter,
  EvidenceFilter,
  EvidenceIndex,
  EvidenceSearchHit,
  EvidenceTopicDetail,
  EvidenceTopicSummary,
  FoodCategory,
  FoodDetailResult,
  FoodItem,
  FoodsDataset,
  GetFoodDetailOptions,
  MealEstimateResult,
  MealItemBreakdown,
  MealItemInput,
  NutrientDetail,
  NutrientKey,
  PortionUsed,
  RankFoodHit,
  RankFoodsOptions,
  RankFoodsResult,
  RankingPresetDefinition,
  RankingPresetId,
  SearchFoodHit,
  SearchFoodsResult,
  SearchFilters,
  UnmeasuredGapEntry,
} from './types.js';

const DEFAULT_EVIDENCE_DISCLAIMER_ZH =
  '本专题库内容基于公开发表的营养学文献与权威膳食指南整理，仅供健康科普与饮食参考，不构成医疗诊断或处方。慢性病患者、孕产妇及特殊人群请遵从临床医生或注册营养师指导。';

function toTopicMap(
  topics?: Map<string, EvidenceTopicDetail> | Record<string, EvidenceTopicDetail>,
): Map<string, EvidenceTopicDetail> {
  if (!topics) return new Map();
  if (topics instanceof Map) return new Map(topics);
  return new Map(Object.entries(topics));
}

function resolvePortion(food: FoodItem, options?: number | GetFoodDetailOptions): PortionUsed {
  if (typeof options === 'number') {
    const grams = Number.isFinite(options) && options > 0 ? roundTo(options, 1) : 100;
    return {
      mode: grams === 100 ? 'per_100g' : 'grams',
      label_zh: grams === 100 ? '每 100 克' : `${grams} 克`,
      label_en: grams === 100 ? 'per 100g' : `${grams}g`,
      grams,
      count: 1,
    };
  }

  const count =
    options?.count !== undefined && Number.isFinite(options.count) && options.count > 0
      ? roundTo(options.count, 2)
      : 1;

  if (options?.portionIndex !== undefined) {
    const idx = Math.trunc(options.portionIndex);
    const portion = food.portions[idx];
    if (portion && Number.isFinite(portion.grams) && portion.grams > 0) {
      const grams = roundTo(portion.grams * count, 1);
      const countLabel = count === 1 ? '' : ` × ${count}`;
      return {
        mode: 'portion',
        label_zh: `${portion.label_zh}${countLabel}`,
        label_en: `${portion.label_en}${countLabel}`,
        grams,
        count,
        note_zh: portion.note_zh || undefined,
      };
    }
    throw new RangeError(
      `Invalid portionIndex ${options.portionIndex} for "${food.name_zh}" (available: 0..${Math.max(0, food.portions.length - 1)})`,
    );
  }

  if (options?.grams !== undefined) {
    const baseGrams = Number.isFinite(options.grams) && options.grams > 0 ? options.grams : 100;
    const grams = roundTo(baseGrams * count, 1);
    return {
      mode: grams === 100 && count === 1 ? 'per_100g' : 'grams',
      label_zh: grams === 100 ? '每 100 克' : `${grams} 克`,
      label_en: grams === 100 ? 'per 100g' : `${grams}g`,
      grams,
      count,
    };
  }

  return {
    mode: 'per_100g',
    label_zh: '每 100 克',
    label_en: 'per 100g',
    grams: 100,
    count: 1,
  };
}

function matchesSearchFilters(food: FoodItem, filters?: SearchFilters): boolean {
  if (!filters) return true;
  if (filters.category && food.category !== filters.category) return false;
  if (filters.categories && filters.categories.length > 0 && !filters.categories.includes(food.category)) {
    return false;
  }
  if (filters.origin && food.origin !== filters.origin) return false;
  if (filters.state && food.state !== filters.state) return false;
  if (filters.tags && filters.tags.length > 0) {
    const foodTags = new Set(food.tags.map((t) => t.toLowerCase()));
    for (const tag of filters.tags) {
      if (!foodTags.has(tag.toLowerCase())) return false;
    }
  }
  return true;
}

export class NutritionEngine {
  public readonly foodsDataset: FoodsDataset;
  public readonly driData: DriDataset;
  public readonly evidenceIndex: EvidenceIndex;
  private readonly evidenceTopics: Map<string, EvidenceTopicDetail>;
  private readonly evidenceCharter?: EvidenceCharter;
  private readonly indexedFoods: IndexedFood[];
  private readonly foodsById: Map<string, IndexedFood>;

  constructor(
    foodsData: FoodsDataset,
    driData: DriDataset,
    evidenceIndex?: EvidenceIndex,
    evidenceTopicsMap?: Map<string, EvidenceTopicDetail> | Record<string, EvidenceTopicDetail>,
    evidenceCharter?: EvidenceCharter,
  ) {
    this.foodsDataset = foodsData;
    this.driData = driData;
    this.evidenceTopics = toTopicMap(evidenceTopicsMap);
    this.evidenceCharter = evidenceCharter;

    if (evidenceIndex) {
      this.evidenceIndex = evidenceIndex;
    } else {
      const synthesized: EvidenceTopicSummary[] = Array.from(this.evidenceTopics.values()).map(
        ({
          mechanisms: _m,
          practical_tips: _p,
          myths_busted: _b,
          food_examples: _f,
          references: _r,
          disclaimer_zh: _d,
          ...summary
        }) => summary,
      );
      this.evidenceIndex = {
        schema_version: '1.0.0',
        updated_at: '',
        disclaimer_zh: DEFAULT_EVIDENCE_DISCLAIMER_ZH,
        topics: synthesized,
      };
    }

    this.indexedFoods = foodsData.foods.map(indexFood);
    this.foodsById = new Map(this.indexedFoods.map((item) => [item.idLower, item]));
  }

  public getRankingPresets(): RankingPresetDefinition[] {
    return listRankingPresets();
  }

  public searchFoods(query: string, filters?: SearchFilters): SearchFoodsResult {
    const normalized = normalizeQuery(query ?? '');
    const hits: SearchFoodHit[] = [];

    for (const idx of this.indexedFoods) {
      if (!matchesSearchFilters(idx.food, filters)) continue;
      const match = scoreFoodMatch(idx, normalized);
      if (match) {
        hits.push({
          food: idx.food,
          score: match.score,
          matched_field: match.field,
        });
      }
    }

    hits.sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      return a.food.name_zh.localeCompare(b.food.name_zh, 'zh-Hans-CN');
    });

    const offset = Math.max(0, Math.trunc(filters?.offset ?? 0));
    const limit =
      filters?.limit !== undefined && filters.limit > 0
        ? Math.trunc(filters.limit)
        : 20;

    const sliced = hits.slice(offset, offset + limit);
    return {
      query: normalized,
      total: hits.length,
      count: sliced.length,
      results: sliced,
    };
  }

  public resolveFood(idOrQuery: string): {
    idx: IndexedFood;
    match_type: FoodDetailResult['match_type'];
  } | null {
    const raw = (idOrQuery ?? '').trim();
    if (!raw) return null;
    const lower = raw.toLowerCase();

    const byId = this.foodsById.get(lower);
    if (byId) return { idx: byId, match_type: 'exact_id' };

    const byName = this.indexedFoods.find((i) => i.nameZhLower === lower);
    if (byName) return { idx: byName, match_type: 'exact_name' };

    const byAlias = this.indexedFoods.find((i) => i.aliasesZhLower.includes(lower));
    if (byAlias) return { idx: byAlias, match_type: 'exact_alias' };

    const byEn = this.indexedFoods.find((i) => i.nameEnLower === lower);
    if (byEn) return { idx: byEn, match_type: 'exact_en' };

    const fuzzy = this.searchFoods(raw, { limit: 1 });
    if (fuzzy.results.length > 0) {
      const top = fuzzy.results[0];
      const topIdx = this.foodsById.get(top.food.id.toLowerCase());
      if (topIdx) return { idx: topIdx, match_type: 'fuzzy' };
    }

    return null;
  }

  public getFoodDetail(
    idOrQuery: string,
    gramsOrOptions?: number | GetFoodDetailOptions,
  ): FoodDetailResult | null {
    const resolved = this.resolveFood(idOrQuery);
    if (!resolved) return null;

    const food = resolved.idx.food;
    const portionUsed = resolvePortion(food, gramsOrOptions);
    const scaled = scalePer100g(food.per_100g, portionUsed.grams);
    const per100gNutrients = buildNutrientDetails(food.per_100g, this.driData);
    const scaledNutrients = buildNutrientDetails(scaled, this.driData);

    const highlights = scaledNutrients
      .filter(
        (n) =>
          n.group !== 'macro' &&
          n.direction === 'higher_better' &&
          n.dri_pct !== null &&
          n.dri_pct >= 15,
      )
      .sort((a, b) => (b.dri_pct ?? 0) - (a.dri_pct ?? 0))
      .slice(0, 8);

    const unmeasuredNutrients = NUTRIENT_KEYS.filter(
      (key) => food.per_100g[key] === null || food.per_100g[key] === undefined,
    );

    const cautions = [...(food.cautions ?? [])];
    for (const n of scaledNutrients) {
      if (n.exceeds_ul && n.ul !== null && n.value !== null) {
        cautions.push(
          `当前份量${n.name_zh}（${n.value}${n.unit}）已超过成人每日可耐受最高摄入量 UL（${n.ul}${n.unit}）`,
        );
      }
    }
    if (unmeasuredNutrients.length > 0) {
      cautions.push(
        `有 ${unmeasuredNutrients.length} 项营养素在源数据库中暂无实测值（标记为 null，未计作 0）`,
      );
    }

    const scaledMacroPct = calcMacroEnergyPct(
      scaled.protein_g,
      scaled.fat_g,
      scaled.carbs_g,
    );
    const scaledProteinDensity = calcProteinPer100kcal(scaled.protein_g, scaled.kcal);

    return {
      match_type: resolved.match_type,
      food,
      portion_used: portionUsed,
      per_100g_nutrients: per100gNutrients,
      scaled,
      scaled_nutrients: scaledNutrients,
      derived: {
        net_carbs_g: scaled.net_carbs_g,
        protein_per_100kcal: scaledProteinDensity,
        macro_energy_pct: scaledMacroPct,
        per_100g_protein_per_100kcal: food.derived.protein_per_100kcal,
        per_100g_macro_energy_pct: food.derived.macro_energy_pct,
      },
      highlights,
      cautions,
      unmeasured_nutrients: unmeasuredNutrients,
    };
  }

  public rankFoodsByNutrient(
    nutrientKeyOrPreset: NutrientKey | RankingPresetId,
    options?: RankFoodsOptions,
  ): RankFoodsResult {
    let preset: RankingPresetDefinition | undefined;
    let nutrientKey: NutrientKey;
    let sortMode: RankFoodsResult['sort_mode'] = 'nutrient';
    let order: 'desc' | 'asc' = options?.order ?? 'desc';

    if (isRankingPresetId(nutrientKeyOrPreset)) {
      preset = RANKING_PRESETS[nutrientKeyOrPreset];
      nutrientKey = preset.nutrient;
      sortMode = preset.sort_mode;
      order = options?.order ?? preset.order;
    } else if (isNutrientKey(nutrientKeyOrPreset)) {
      nutrientKey = nutrientKeyOrPreset;
    } else {
      throw new Error(
        `Unknown nutrient key or ranking preset: "${String(nutrientKeyOrPreset)}"`,
      );
    }

    const driRef = this.driData[nutrientKey];
    const hasExplicitCategoryFilter =
      Boolean(options?.category) || Boolean(options?.categories && options.categories.length > 0);

    const excludedCategories = new Set<FoodCategory>();
    if (options?.excludeCategories) {
      for (const c of options.excludeCategories) excludedCategories.add(c);
    } else if (preset?.exclude_categories && !hasExplicitCategoryFilter && !options?.includeHerbsSpices) {
      for (const c of preset.exclude_categories) excludedCategories.add(c);
    }

    const minProtein = options?.minProtein ?? preset?.min_protein_g;
    const maxKcal = options?.maxKcal ?? preset?.max_kcal;
    const maxFat = options?.maxFat;
    const maxSodium = options?.maxSodium ?? preset?.max_sodium_mg;
    const minPotassium = options?.minPotassium ?? preset?.min_potassium_mg;
    const minFiber = options?.minFiber ?? preset?.min_fiber_g;

    let nullExcludedCount = 0;
    const candidates: Array<{
      food: FoodItem;
      value: number;
      metricValue: number;
      metricLabel: string;
      ratio: number | null;
    }> = [];

    for (const { food } of this.indexedFoods) {
      if (excludedCategories.has(food.category)) continue;
      if (!matchesSearchFilters(food, options)) continue;

      const val = food.per_100g[nutrientKey];
      if (val === null || val === undefined) {
        nullExcludedCount += 1;
        continue;
      }
      if (options?.excludeZero && val === 0) continue;

      const kcal = food.per_100g.kcal;
      const protein = food.per_100g.protein_g;
      const fat = food.per_100g.fat_g;
      const sodium = food.per_100g.sodium_mg;
      const potassium = food.per_100g.potassium_mg;
      const fiber = food.per_100g.fiber_g;

      if (minProtein !== undefined && (protein === null || protein < minProtein)) continue;
      if (maxKcal !== undefined && (kcal === null || kcal > maxKcal)) continue;
      if (maxFat !== undefined && (fat === null || fat > maxFat)) continue;
      if (maxSodium !== undefined && (sodium === null || sodium > maxSodium)) continue;
      if (minPotassium !== undefined && (potassium === null || potassium < minPotassium)) continue;
      if (minFiber !== undefined && (fiber === null || fiber < minFiber)) continue;

      const kNaRatio =
        potassium !== null && sodium !== null
          ? sodium > 0
            ? roundTo(potassium / sodium, 1)
            : null
          : null;

      let metricValue = val;
      let metricLabel = `${val} ${driRef.unit}/100g`;

      if (sortMode === 'protein_per_100kcal') {
        const pd = food.derived.protein_per_100kcal ?? calcProteinPer100kcal(protein, kcal);
        if (pd === null) {
          nullExcludedCount += 1;
          continue;
        }
        metricValue = pd;
        metricLabel = `${pd} g/100kcal`;
      } else if (sortMode === 'potassium_to_sodium_ratio') {
        if (kNaRatio === null) {
          nullExcludedCount += 1;
          continue;
        }
        metricValue = kNaRatio;
        metricLabel = `K:Na ${kNaRatio}:1`;
      }

      candidates.push({
        food,
        value: val,
        metricValue,
        metricLabel,
        ratio: kNaRatio,
      });
    }

    candidates.sort((a, b) => {
      if (a.metricValue !== b.metricValue) {
        return order === 'desc'
          ? b.metricValue - a.metricValue
          : a.metricValue - b.metricValue;
      }
      if (a.value !== b.value) {
        return order === 'desc' ? b.value - a.value : a.value - b.value;
      }
      return a.food.name_zh.localeCompare(b.food.name_zh, 'zh-Hans-CN');
    });

    const offset = Math.max(0, Math.trunc(options?.offset ?? 0));
    const limit =
      options?.limit !== undefined && options.limit > 0
        ? Math.trunc(options.limit)
        : 20;

    const results: RankFoodHit[] = candidates.slice(offset, offset + limit).map((c, idx) => ({
      rank: offset + idx + 1,
      food: c.food,
      value: c.value,
      metric_value: c.metricValue,
      metric_label: c.metricLabel,
      unit: sortMode === 'protein_per_100kcal' ? 'g/100kcal' : driRef.unit,
      dri_pct: calcNutrientDriPctSafe(c.value, driRef),
      kcal_per_100g: c.food.per_100g.kcal,
      protein_per_100kcal:
        c.food.derived.protein_per_100kcal ??
        calcProteinPer100kcal(c.food.per_100g.protein_g, c.food.per_100g.kcal),
      potassium_to_sodium_ratio: c.ratio,
    }));

    return {
      criterion: nutrientKey,
      criterion_name_zh: preset ? preset.label_zh : driRef.name_zh,
      criterion_name_en: preset ? preset.label_en : driRef.name_en,
      unit: sortMode === 'protein_per_100kcal' ? 'g/100kcal' : driRef.unit,
      sort_mode: sortMode,
      order,
      preset,
      dri_ref: driRef,
      total_matched: candidates.length,
      null_excluded_count: nullExcludedCount,
      count: results.length,
      results,
    };
  }

  public estimateMeal(items: MealItemInput[]): MealEstimateResult {
    const resolvedItems: MealItemBreakdown[] = [];
    const unresolvedItems: MealItemInput[] = [];

    const sums = {} as Record<NutrientKey, number>;
    const measuredCounts = {} as Record<NutrientKey, number>;
    const unmeasuredCounts = {} as Record<NutrientKey, number>;
    for (const key of NUTRIENT_KEYS) {
      sums[key] = 0;
      measuredCounts[key] = 0;
      unmeasuredCounts[key] = 0;
    }

    let totalGrams = 0;

    for (const item of items) {
      const resolved = this.resolveFood(item.foodId);
      if (!resolved) {
        unresolvedItems.push(item);
        continue;
      }

      const food = resolved.idx.food;
      let portionUsed: PortionUsed;
      try {
        portionUsed = resolvePortion(food, {
          grams: item.grams,
          portionIndex: item.portionIndex,
          count: item.count,
        });
      } catch {
        // Fall back to unresolved if caller requested an out-of-range portionIndex
        unresolvedItems.push(item);
        continue;
      }

      const scaled = scalePer100g(food.per_100g, portionUsed.grams);
      totalGrams += portionUsed.grams;

      let itemUnmeasured = 0;
      for (const key of NUTRIENT_KEYS) {
        const val = scaled[key];
        if (val === null || val === undefined) {
          unmeasuredCounts[key] += 1;
          itemUnmeasured += 1;
        } else {
          // Use unrounded scaled contribution when summing to avoid rounding drift
          const rawPer100 = food.per_100g[key] ?? 0;
          sums[key] += (rawPer100 * portionUsed.grams) / 100;
          measuredCounts[key] += 1;
        }
      }

      resolvedItems.push({
        food_id: food.id,
        name_zh: food.name_zh,
        name_en: food.name_en,
        category: food.category,
        origin: food.origin,
        state: food.state,
        portion_used: portionUsed,
        kcal: scaled.kcal,
        protein_g: scaled.protein_g,
        fat_g: scaled.fat_g,
        carbs_g: scaled.carbs_g,
        fiber_g: scaled.fiber_g,
        net_carbs_g: scaled.net_carbs_g,
        sodium_mg: scaled.sodium_mg,
        potassium_mg: scaled.potassium_mg,
        unmeasured_nutrients_count: itemUnmeasured,
      });
    }

    const totals = {} as Record<NutrientKey, number | null>;
    const coverage = {} as Partial<Record<NutrientKey, { measured: number; unmeasured: number }>>;
    const gaps: UnmeasuredGapEntry[] = [];

    for (const key of NUTRIENT_KEYS) {
      const measured = measuredCounts[key];
      const unmeasured = unmeasuredCounts[key];
      coverage[key] = { measured, unmeasured };
      // If NO food in this meal had a measured value, total MUST be null (never 0)
      totals[key] = measured === 0 ? null : roundNutrient(sums[key], key);

      if (resolvedItems.length > 0 && unmeasured > 0) {
        gaps.push({
          key,
          name_zh: this.driData[key].name_zh,
          unmeasured_items_count: unmeasured,
          measured_items_count: measured,
          total_items: resolvedItems.length,
          is_completely_unmeasured: measured === 0,
        });
      }
    }

    const nutrients = buildNutrientDetails(totals, this.driData, coverage);

    const highlights = nutrients
      .filter(
        (n) =>
          n.group !== 'macro' &&
          n.direction === 'higher_better' &&
          n.dri_pct !== null &&
          n.dri_pct >= 20,
      )
      .sort((a, b) => (b.dri_pct ?? 0) - (a.dri_pct ?? 0))
      .slice(0, 8);

    const cautions: string[] = [];
    const sodiumDetail = nutrients.find((n) => n.key === 'sodium_mg');
    if (sodiumDetail?.dri_pct !== null && sodiumDetail?.dri_pct !== undefined) {
      if (sodiumDetail.dri_pct >= 100) {
        cautions.push(
          `本餐钠含量达 ${sodiumDetail.value}mg（已达成人每日参考值 ${sodiumDetail.dri_pct}%），请注意当日控盐与补钾。`,
        );
      } else if (sodiumDetail.dri_pct >= 50) {
        cautions.push(
          `本餐钠含量达 ${sodiumDetail.value}mg（约占成人每日参考值 ${sodiumDetail.dri_pct}%），建议其余餐次清淡少盐。`,
        );
      }
    }

    const satFatDetail = nutrients.find((n) => n.key === 'saturated_fat_g');
    if (satFatDetail?.dri_pct !== null && satFatDetail?.dri_pct !== undefined && satFatDetail.dri_pct >= 60) {
      cautions.push(
        `本餐饱和脂肪 ${satFatDetail.value}g（约占成人每日参考上限 ${satFatDetail.dri_pct}%）。`,
      );
    }

    for (const n of nutrients) {
      if (n.exceeds_ul && n.ul !== null && n.value !== null) {
        cautions.push(
          `本餐${n.name_zh}（${n.value}${n.unit}）已超过成人每日可耐受最高摄入量 UL（${n.ul}${n.unit}）。`,
        );
      }
    }

    if (gaps.length > 0) {
      cautions.push(
        `本餐有 ${gaps.length} 项营养素在部分或全部食材中缺少实测值，相关汇总仅计入已测食材（见 unmeasured_summary）。`,
      );
    }

    const noteZh =
      gaps.length === 0
        ? resolvedItems.length === 0
          ? '尚未加入任何食材。'
          : '本餐全部 37 项营养素均在所有食材中有实测数据。'
        : `共 ${gaps.length} 项营养素存在缺失（null 未计作 0），合计值仅反映已测食材的已知下限。`;

    return {
      item_count: resolvedItems.length,
      total_grams: roundTo(totalGrams, 1),
      items: resolvedItems,
      unresolved_items: unresolvedItems,
      totals,
      nutrients,
      total_kcal: totals.kcal,
      total_kj: totals.kj,
      total_macros: {
        protein_g: totals.protein_g,
        fat_g: totals.fat_g,
        carbs_g: totals.carbs_g,
        fiber_g: totals.fiber_g,
        net_carbs_g: totals.net_carbs_g,
        sugar_g: totals.sugar_g,
      },
      macro_energy_pct: calcMacroEnergyPct(totals.protein_g, totals.fat_g, totals.carbs_g),
      protein_per_100kcal: calcProteinPer100kcal(totals.protein_g, totals.kcal),
      highlights,
      cautions,
      unmeasured_summary: {
        nutrients_with_gaps_count: gaps.length,
        nutrients_with_gaps: gaps,
        note_zh: noteZh,
      },
    };
  }

  public listEvidenceTopics(filter?: EvidenceFilter): EvidenceTopicSummary[] {
    let topics = [...this.evidenceIndex.topics];

    if (filter?.audience) {
      topics = topics.filter((t) => t.target_audiences.includes(filter.audience!));
    }
    if (filter?.nutrient) {
      topics = topics.filter((t) => t.related_nutrients.includes(filter.nutrient!));
    }
    if (filter?.category) {
      topics = topics.filter((t) => t.related_categories.includes(filter.category!));
    }
    if (filter?.keyword && filter.keyword.trim().length > 0) {
      const matchedSlugs = new Set(
        this.searchEvidenceTopics(filter.keyword).map((hit) => hit.topic.slug),
      );
      topics = topics.filter((t) => matchedSlugs.has(t.slug));
    }

    return topics;
  }

  public getEvidenceTopic(slug: string): EvidenceTopicDetail | null {
    const clean = (slug ?? '').trim().toLowerCase();
    if (!clean) return null;
    for (const [key, detail] of this.evidenceTopics.entries()) {
      if (key.toLowerCase() === clean) return detail;
    }
    return null;
  }

  public searchEvidenceTopics(query: string): EvidenceSearchHit[] {
    const normalized = normalizeQuery(query ?? '');
    if (!normalized) {
      return this.evidenceIndex.topics.map((topic) => ({ topic, score: 1 }));
    }

    const tokens = normalized.split(' ').filter(Boolean);
    const hits: EvidenceSearchHit[] = [];

    for (const topic of this.evidenceIndex.topics) {
      const detail = this.evidenceTopics.get(topic.slug);
      const titleLower = topic.title.toLowerCase();
      const subtitleLower = topic.subtitle.toLowerCase();
      const slugLower = topic.slug.toLowerCase();
      const tldrLower = topic.tldr.join(' ').toLowerCase();
      const nutrientsLower = topic.related_nutrients.join(' ').toLowerCase();
      const detailCorpus = detail
        ? [
            detail.population_scope_zh ?? '',
            detail.self_adjustment_zh ?? '',
            ...(detail.limitations_zh ?? []),
            ...detail.mechanisms.map((m) => `${m.heading} ${m.body}`),
            ...detail.practical_tips.map((p) => `${p.action} ${p.detail}`),
            ...detail.myths_busted.map((b) => `${b.myth} ${b.reality}`),
            ...detail.food_examples.map((f) => `${f.name_zh} ${f.why}`),
          ]
            .join(' ')
            .toLowerCase()
        : (topic.population_scope_zh ?? '').toLowerCase();

      let score = 0;
      let allMatched = true;

      for (const token of tokens) {
        let tokenScore = 0;
        if (slugLower === token) tokenScore = 100;
        else if (titleLower.includes(token)) tokenScore = 80;
        else if (subtitleLower.includes(token)) tokenScore = 60;
        else if (tldrLower.includes(token)) tokenScore = 45;
        else if (nutrientsLower.includes(token)) tokenScore = 40;
        else if (detailCorpus.includes(token)) tokenScore = 25;

        if (tokenScore === 0) {
          allMatched = false;
          break;
        }
        score += tokenScore;
      }

      if (allMatched && score > 0) {
        hits.push({ topic, score });
      }
    }

    hits.sort((a, b) => b.score - a.score);
    return hits;
  }

  public getEvidenceCharter(): EvidenceCharter | null {
    return this.evidenceCharter ?? null;
  }

  public getEvidenceDisclaimer(): string {
    return this.evidenceIndex.disclaimer_zh || DEFAULT_EVIDENCE_DISCLAIMER_ZH;
  }

  public getStats(): DatasetStats {
    const byCategory: Record<string, number> = {};
    const byOrigin: Record<string, number> = {};
    const byState: Record<string, number> = {};
    const bySource: Record<string, number> = {};
    const measuredCounts = {} as Record<NutrientKey, number>;
    for (const key of NUTRIENT_KEYS) measuredCounts[key] = 0;

    for (const food of this.foodsDataset.foods) {
      byCategory[food.category] = (byCategory[food.category] ?? 0) + 1;
      byOrigin[food.origin] = (byOrigin[food.origin] ?? 0) + 1;
      byState[food.state] = (byState[food.state] ?? 0) + 1;
      bySource[food.source] = (bySource[food.source] ?? 0) + 1;
      for (const key of NUTRIENT_KEYS) {
        if (food.per_100g[key] !== null && food.per_100g[key] !== undefined) {
          measuredCounts[key] += 1;
        }
      }
    }

    const total = this.foodsDataset.foods.length;
    const coveragePct = {} as Record<NutrientKey, number>;
    for (const key of NUTRIENT_KEYS) {
      coveragePct[key] = total > 0 ? roundTo((measuredCounts[key] / total) * 100, 1) : 0;
    }

    return {
      total_foods: total,
      by_category: byCategory,
      by_origin: byOrigin,
      by_state: byState,
      by_source: bySource,
      nutrient_coverage_pct: coveragePct,
      evidence_topics_count: this.evidenceIndex.topics.length,
      evidence_details_loaded_count: this.evidenceTopics.size,
    };
  }
}

function calcNutrientDriPctSafe(value: number, driRef: DriDataset[NutrientKey]): number | null {
  if (!driRef.adult_ref || driRef.adult_ref <= 0) return null;
  return roundTo((value / driRef.adult_ref) * 100, 1);
}
