import {
  buildNutrientDetails, calcMacroEnergyPct, calcProteinPer100kcal, isNutrientKey,
  makeNutrientDetail, NUTRIENT_COUNT, NUTRIENT_INDEX, roundNutrientByIdx, roundTo, scalePer100g,
} from './math.js';
import { isRankingPresetId, listRankingPresets, RANKING_PRESETS } from './presets.js';
import { buildSearchIndex, getSearchCandidates, normalizeQuery, scoreFoodMatch } from './search.js';
import type { IndexedFood, SearchIndex } from './search.js';
import { NUTRIENT_KEYS } from './types.js';
import type {
  DatasetStats, DriDataset, DriEntry, EvidenceCharter, EvidenceFilter, EvidenceIndex,
  EvidenceSearchHit, EvidenceTopicDetail, EvidenceTopicSummary, FoodCategory, FoodDetailResult,
  FoodItem, FoodsDataset, GetFoodDetailOptions, MealEstimateResult, MealItemBreakdown,
  MealItemInput, NutrientDetail, NutrientKey, PortionUsed, RankFoodHit, RankFoodsOptions,
  RankFoodsResult, RankingPresetDefinition, RankingPresetId, SearchFoodHit, SearchFoodsResult,
  SearchFilters, UnmeasuredGapEntry,
} from './types.js';

const DEFAULT_DISCLAIMER_ZH = '本专题库内容基于公开发表的营养学文献与权威膳食指南整理，仅供健康科普与饮食参考，不构成医疗诊断或处方。慢性病患者、孕产妇及特殊人群请遵从临床医生或注册营养师指导。';
const IDX_KCAL = NUTRIENT_INDEX.kcal, IDX_PROTEIN = NUTRIENT_INDEX.protein_g, IDX_FAT = NUTRIENT_INDEX.fat_g;
const IDX_CARBS = NUTRIENT_INDEX.carbs_g, IDX_FIBER = NUTRIENT_INDEX.fiber_g, IDX_SODIUM = NUTRIENT_INDEX.sodium_mg;
const IDX_POTASSIUM = NUTRIENT_INDEX.potassium_mg, IDX_SAT_FAT = NUTRIENT_INDEX.saturated_fat_g;

function resolvePortion(food: FoodItem, options?: number | GetFoodDetailOptions): PortionUsed {
  if (typeof options === 'number') {
    const g = Number.isFinite(options) && options >= 0 ? roundTo(options, 1) : 100;
    return { mode: g === 100 ? 'per_100g' : 'grams', label_zh: g === 100 ? '每 100 克' : `${g} 克`, label_en: g === 100 ? 'per 100g' : `${g}g`, grams: g, count: 1 };
  }
  const count = options?.count !== undefined && Number.isFinite(options.count) && options.count >= 0 ? roundTo(options.count, 2) : 1;
  if (options?.portionIndex !== undefined) {
    const p = food.portions[Math.trunc(options.portionIndex)];
    if (!p || !Number.isFinite(p.grams) || p.grams <= 0) {
      throw new RangeError(`Invalid portionIndex ${options.portionIndex} for "${food.name_zh}" (available: 0..${Math.max(0, food.portions.length - 1)})`);
    }
    return { mode: 'portion', label_zh: `${p.label_zh}${count === 1 ? '' : ` × ${count}`}`, label_en: `${p.label_en}${count === 1 ? '' : ` × ${count}`}`, grams: roundTo(p.grams * count, 1), count, note_zh: p.note_zh || undefined };
  }
  if (options?.grams !== undefined) {
    const g = roundTo((Number.isFinite(options.grams) && options.grams >= 0 ? options.grams : 100) * count, 1);
    return { mode: g === 100 && count === 1 ? 'per_100g' : 'grams', label_zh: g === 100 ? '每 100 克' : `${g} 克`, label_en: g === 100 ? 'per 100g' : `${g}g`, grams: g, count };
  }
  return { mode: 'per_100g', label_zh: '每 100 克', label_en: 'per 100g', grams: 100, count: 1 };
}

function matchesFilters(food: FoodItem, filters?: SearchFilters, tagSet?: Set<string>): boolean {
  if (!filters) return true;
  if (filters.category && food.category !== filters.category) return false;
  if (filters.categories && filters.categories.length > 0 && !filters.categories.includes(food.category)) return false;
  if (filters.origin && food.origin !== filters.origin) return false;
  if (filters.state && food.state !== filters.state) return false;
  if (tagSet && tagSet.size > 0) {
    const ft = new Set(food.tags.map((t) => t.toLowerCase()));
    for (const t of tagSet) if (!ft.has(t)) return false;
  }
  return true;
}

export class NutritionEngine {
  public readonly foodsDataset: FoodsDataset;
  public readonly driData: DriDataset;
  public readonly evidenceIndex: EvidenceIndex;
  private readonly evidenceTopics: Map<string, EvidenceTopicDetail>;
  private readonly evidenceCharter?: EvidenceCharter;
  private readonly searchIndex: SearchIndex;
  private readonly driList: DriEntry[];
  /** Column-major nutrient matrix [nutrientIdx] => Float64Array(nFoods); NaN represents null. */
  private readonly matrix: Float64Array[];
  private readonly proteinDensity: Float64Array;
  private readonly kNaRatio: Float64Array;
  private readonly sortCache = new Map<string, Int32Array>();

  constructor(
    foodsData: FoodsDataset,
    driData: DriDataset,
    evidenceIndex?: EvidenceIndex,
    evidenceTopicsMap?: Map<string, EvidenceTopicDetail> | Record<string, EvidenceTopicDetail>,
    evidenceCharter?: EvidenceCharter,
  ) {
    this.foodsDataset = foodsData;
    this.driData = driData;
    this.evidenceCharter = evidenceCharter;
    this.evidenceTopics = evidenceTopicsMap instanceof Map
      ? new Map(evidenceTopicsMap)
      : new Map(evidenceTopicsMap ? Object.entries(evidenceTopicsMap) : []);
    this.evidenceIndex = evidenceIndex ?? {
      schema_version: '1.0.0', updated_at: '', disclaimer_zh: DEFAULT_DISCLAIMER_ZH,
      topics: Array.from(this.evidenceTopics.values()).map(({ mechanisms: _m, practical_tips: _p, myths_busted: _b, food_examples: _f, references: _r, disclaimer_zh: _d, ...s }) => s),
    };

    const foods = foodsData.foods;
    const n = foods.length;
    this.searchIndex = buildSearchIndex(foods);
    this.driList = NUTRIENT_KEYS.map((k) => driData[k]);
    this.matrix = Array.from({ length: NUTRIENT_COUNT }, () => new Float64Array(n));
    this.proteinDensity = new Float64Array(n);
    this.kNaRatio = new Float64Array(n);

    for (let f = 0; f < n; f += 1) {
      const p = foods[f].per_100g;
      for (let k = 0; k < NUTRIENT_COUNT; k += 1) {
        const v = p[NUTRIENT_KEYS[k]];
        this.matrix[k][f] = v === null || v === undefined ? Number.NaN : v;
      }
      const pd = foods[f].derived.protein_per_100kcal ?? calcProteinPer100kcal(p.protein_g, p.kcal);
      this.proteinDensity[f] = pd === null ? Number.NaN : pd;
      this.kNaRatio[f] = p.potassium_mg !== null && p.sodium_mg !== null && p.sodium_mg > 0
        ? roundTo(p.potassium_mg / p.sodium_mg, 1)
        : Number.NaN;
    }
  }

  private getSortedIndices(cacheKey: string, col: Float64Array, tieCol?: Float64Array): Int32Array {
    const cached = this.sortCache.get(cacheKey);
    if (cached) return cached;
    const foods = this.searchIndex.foods;
    const indices: number[] = [];
    for (let i = 0; i < col.length; i += 1) if (!Number.isNaN(col[i])) indices.push(i);
    indices.sort((a, b) => {
      if (col[a] !== col[b]) return col[b] - col[a]; // desc canonical
      if (tieCol && tieCol[a] !== tieCol[b]) return tieCol[b] - tieCol[a];
      return foods[a].food.name_zh.localeCompare(foods[b].food.name_zh, 'zh-Hans-CN');
    });
    const packed = Int32Array.from(indices);
    this.sortCache.set(cacheKey, packed);
    return packed;
  }

  public getRankingPresets(): RankingPresetDefinition[] { return listRankingPresets(); }

  public searchFoods(query: string, filters?: SearchFilters): SearchFoodsResult {
    const normalized = normalizeQuery(query ?? '');
    const tagSet = filters?.tags?.length ? new Set(filters.tags.map((t) => t.toLowerCase())) : undefined;
    const offset = Math.max(0, Math.trunc(filters?.offset ?? 0));
    const limit = filters?.limit !== undefined && filters.limit > 0 ? Math.trunc(filters.limit) : 20;
    const hits: SearchFoodHit[] = [];

    if (!normalized) {
      const order = this.searchIndex.browseOrder;
      for (let i = 0; i < order.length; i += 1) {
        const entry = this.searchIndex.foods[order[i]];
        if (matchesFilters(entry.food, filters, tagSet)) {
          hits.push({ food: entry.food, score: entry.isFoundation ? 10 : 1, matched_field: 'browse' });
        }
      }
      const sliced = hits.slice(offset, offset + limit);
      return { query: '', total: hits.length, count: sliced.length, results: sliced };
    }

    const candidates = getSearchCandidates(this.searchIndex, normalized);
    const rawLower = (query ?? '').trim().toLowerCase();
    for (let i = 0; i < candidates.length; i += 1) {
      const entry = this.searchIndex.foods[candidates[i]];
      if (!matchesFilters(entry.food, filters, tagSet)) continue;
      const m = entry.nameZhLower === rawLower || entry.idLower === rawLower
        ? { score: 1000 + (entry.isFoundation ? 6 : 0) + (entry.isRaw ? 2 : 0), field: (entry.idLower === rawLower ? 'id' : 'name_zh') as SearchFoodHit['matched_field'] }
        : scoreFoodMatch(entry, normalized);
      if (m) hits.push({ food: entry.food, score: m.score, matched_field: m.field });
    }
    hits.sort((a, b) => (b.score !== a.score ? b.score - a.score : a.food.name_zh.localeCompare(b.food.name_zh, 'zh-Hans-CN')));
    const sliced = hits.slice(offset, offset + limit);
    return { query: normalized, total: hits.length, count: sliced.length, results: sliced };
  }

  public resolveFood(idOrQuery: string): { idx: IndexedFood; match_type: FoodDetailResult['match_type'] } | null {
    const raw = (idOrQuery ?? '').trim();
    if (!raw) return null;
    const lower = raw.toLowerCase();
    const si = this.searchIndex;
    const byId = si.byId.get(lower); if (byId) return { idx: byId, match_type: 'exact_id' };
    const byName = si.byNameZh.get(lower); if (byName) return { idx: byName, match_type: 'exact_name' };
    const byAlias = si.byAliasZh.get(lower); if (byAlias) return { idx: byAlias, match_type: 'exact_alias' };
    const byEn = si.byNameEn.get(lower); if (byEn) return { idx: byEn, match_type: 'exact_en' };
    const fuzzy = this.searchFoods(raw, { limit: 1 });
    if (fuzzy.results.length > 0) {
      const top = si.byId.get(fuzzy.results[0].food.id.toLowerCase());
      if (top) return { idx: top, match_type: 'fuzzy' };
    }
    return null;
  }

  public getFoodDetail(idOrQuery: string, gramsOrOptions?: number | GetFoodDetailOptions): FoodDetailResult | null {
    const resolved = this.resolveFood(idOrQuery);
    if (!resolved) return null;
    const food = resolved.idx.food;
    const portionUsed = resolvePortion(food, gramsOrOptions);
    const scaled = scalePer100g(food.per_100g, portionUsed.grams);
    const per100gNutrients = buildNutrientDetails(food.per_100g, this.driData);
    const scaledNutrients = buildNutrientDetails(scaled, this.driData);
    const highlights = scaledNutrients
      .filter((n) => n.group !== 'macro' && n.direction === 'higher_better' && n.dri_pct !== null && n.dri_pct >= 15)
      .sort((a, b) => (b.dri_pct ?? 0) - (a.dri_pct ?? 0))
      .slice(0, 8);
    const unmeasured = NUTRIENT_KEYS.filter((k) => food.per_100g[k] === null || food.per_100g[k] === undefined);
    const cautions = [...(food.cautions ?? [])];
    for (const n of scaledNutrients) {
      if (n.exceeds_ul && n.ul !== null && n.value !== null) {
        cautions.push(`当前份量${n.name_zh}（${n.value}${n.unit}）已超过成人每日可耐受最高摄入量 UL（${n.ul}${n.unit}）`);
      }
    }
    if (unmeasured.length > 0) cautions.push(`有 ${unmeasured.length} 项营养素在源数据库中暂无实测值（标记为 null，未计作 0）`);

    return {
      match_type: resolved.match_type, food, portion_used: portionUsed,
      per_100g_nutrients: per100gNutrients, scaled, scaled_nutrients: scaledNutrients,
      derived: {
        net_carbs_g: scaled.net_carbs_g,
        protein_per_100kcal: calcProteinPer100kcal(scaled.protein_g, scaled.kcal),
        macro_energy_pct: calcMacroEnergyPct(scaled.protein_g, scaled.fat_g, scaled.carbs_g),
        per_100g_protein_per_100kcal: food.derived.protein_per_100kcal,
        per_100g_macro_energy_pct: food.derived.macro_energy_pct,
      },
      highlights, cautions, unmeasured_nutrients: unmeasured,
    };
  }

  public rankFoodsByNutrient(nutrientKeyOrPreset: NutrientKey | RankingPresetId, options?: RankFoodsOptions): RankFoodsResult {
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
      throw new Error(`Unknown nutrient key or ranking preset: "${String(nutrientKeyOrPreset)}"`);
    }

    const nIdx = NUTRIENT_INDEX[nutrientKey];
    const driRef = this.driList[nIdx];
    const valCol = this.matrix[nIdx];
    const metricCol = sortMode === 'protein_per_100kcal' ? this.proteinDensity : sortMode === 'potassium_to_sodium_ratio' ? this.kNaRatio : valCol;
    const sorted = this.getSortedIndices(`${sortMode}:${nutrientKey}`, metricCol, sortMode === 'nutrient' ? undefined : valCol);
    const unit = sortMode === 'protein_per_100kcal' ? 'g/100kcal' : driRef.unit;

    const hasExplicitCat = Boolean(options?.category) || Boolean(options?.categories?.length);
    const excluded = options?.excludeCategories
      ? new Set<FoodCategory>(options.excludeCategories)
      : preset?.exclude_categories && !hasExplicitCat && !options?.includeHerbsSpices
        ? new Set<FoodCategory>(preset.exclude_categories)
        : undefined;
    const tagSet = options?.tags?.length ? new Set(options.tags.map((t) => t.toLowerCase())) : undefined;
    const minP = options?.minProtein ?? preset?.min_protein_g;
    const maxK = options?.maxKcal ?? preset?.max_kcal;
    const maxF = options?.maxFat;
    const maxNa = options?.maxSodium ?? preset?.max_sodium_mg;
    const minPo = options?.minPotassium ?? preset?.min_potassium_mg;
    const minFi = options?.minFiber ?? preset?.min_fiber_g;
    const excludeZero = Boolean(options?.excludeZero);
    const hasFilter = Boolean(excluded || options?.category || options?.categories?.length || options?.origin || options?.state || tagSet || minP !== undefined || maxK !== undefined || maxF !== undefined || maxNa !== undefined || minPo !== undefined || minFi !== undefined);

    const foods = this.searchIndex.foods;
    const passRangeAndCat = (fIdx: number): boolean => {
      const food = foods[fIdx].food;
      if (excluded?.has(food.category)) return false;
      if (!matchesFilters(food, options, tagSet)) return false;
      if (minP !== undefined && !(this.matrix[IDX_PROTEIN][fIdx] >= minP)) return false;
      if (maxK !== undefined && !(this.matrix[IDX_KCAL][fIdx] <= maxK)) return false;
      if (maxF !== undefined && !(this.matrix[IDX_FAT][fIdx] <= maxF)) return false;
      if (maxNa !== undefined && !(this.matrix[IDX_SODIUM][fIdx] <= maxNa)) return false;
      if (minPo !== undefined && !(this.matrix[IDX_POTASSIUM][fIdx] >= minPo)) return false;
      if (minFi !== undefined && !(this.matrix[IDX_FIBER][fIdx] >= minFi)) return false;
      return true;
    };

    const offset = Math.max(0, Math.trunc(options?.offset ?? 0));
    const limit = options?.limit !== undefined && options.limit > 0 ? Math.trunc(options.limit) : 20;
    const endIdx = offset + limit;
    const results: RankFoodHit[] = [];
    let totalMatched = 0;

    // Fast path over pre-sorted Int32Array (zero re-sort!)
    const start = order === 'desc' ? 0 : sorted.length - 1;
    const step = order === 'desc' ? 1 : -1;
    for (let p = start; p >= 0 && p < sorted.length; p += step) {
      const fIdx = sorted[p];
      const v = valCol[fIdx];
      if (Number.isNaN(v) || (excludeZero && v === 0)) continue;
      if (hasFilter && !passRangeAndCat(fIdx)) continue;
      if (totalMatched >= offset && totalMatched < endIdx) {
        const m = metricCol[fIdx];
        const food = foods[fIdx].food;
        const kcalRaw = this.matrix[IDX_KCAL][fIdx];
        const pdRaw = this.proteinDensity[fIdx];
        const ratioRaw = this.kNaRatio[fIdx];
        results.push({
          rank: totalMatched + 1, food, value: v, metric_value: m,
          metric_label: sortMode === 'protein_per_100kcal' ? `${m} g/100kcal` : sortMode === 'potassium_to_sodium_ratio' ? `K:Na ${m}:1` : `${v} ${driRef.unit}/100g`,
          unit,
          dri_pct: driRef.adult_ref > 0 ? roundTo((v / driRef.adult_ref) * 100, 1) : null,
          kcal_per_100g: Number.isNaN(kcalRaw) ? null : kcalRaw,
          protein_per_100kcal: Number.isNaN(pdRaw) ? null : pdRaw,
          potassium_to_sodium_ratio: Number.isNaN(ratioRaw) ? null : ratioRaw,
        });
      }
      totalMatched += 1;
    }

    // Exact null conservation count inside the same filtered universe
    let nullExcluded = 0;
    if (!hasFilter) {
      nullExcluded = foods.length - sorted.length;
    } else {
      for (let fIdx = 0; fIdx < foods.length; fIdx += 1) {
        if ((Number.isNaN(valCol[fIdx]) || Number.isNaN(metricCol[fIdx])) && passRangeAndCat(fIdx)) {
          nullExcluded += 1;
        }
      }
    }

    return {
      criterion: nutrientKey, criterion_name_zh: preset ? preset.label_zh : driRef.name_zh,
      criterion_name_en: preset ? preset.label_en : driRef.name_en, unit, sort_mode: sortMode, order,
      preset, dri_ref: driRef, total_matched: totalMatched, null_excluded_count: nullExcluded,
      count: results.length, results,
    };
  }

  public estimateMeal(items: MealItemInput[]): MealEstimateResult {
    const resolvedItems: MealItemBreakdown[] = [];
    const unresolvedItems: MealItemInput[] = [];
    const sums = new Float64Array(NUTRIENT_COUNT);
    const measured = new Int32Array(NUTRIENT_COUNT);
    const unmeasured = new Int32Array(NUTRIENT_COUNT);
    let totalGrams = 0;

    for (let i = 0; i < items.length; i += 1) {
      const item = items[i];
      const resolved = this.resolveFood(item.foodId);
      if (!resolved) { unresolvedItems.push(item); continue; }
      const { food, idx: fIdx } = resolved.idx;
      let portionUsed: PortionUsed;
      try { portionUsed = resolvePortion(food, { grams: item.grams, portionIndex: item.portionIndex, count: item.count }); }
      catch { unresolvedItems.push(item); continue; }

      const grams = portionUsed.grams;
      totalGrams += grams;
      let itemUnmeasured = 0;
      for (let k = 0; k < NUTRIENT_COUNT; k += 1) {
        const raw = this.matrix[k][fIdx];
        if (Number.isNaN(raw)) { unmeasured[k] += 1; itemUnmeasured += 1; }
        else { sums[k] += (raw * grams) / 100; measured[k] += 1; }
      }
      const sc = (k: number) => (Number.isNaN(this.matrix[k][fIdx]) ? null : roundNutrientByIdx((this.matrix[k][fIdx] * grams) / 100, k));
      resolvedItems.push({
        food_id: food.id, name_zh: food.name_zh, name_en: food.name_en,
        category: food.category, origin: food.origin, state: food.state, portion_used: portionUsed,
        kcal: sc(IDX_KCAL), protein_g: sc(IDX_PROTEIN), fat_g: sc(IDX_FAT), carbs_g: sc(IDX_CARBS),
        fiber_g: sc(IDX_FIBER), net_carbs_g: sc(NUTRIENT_INDEX.net_carbs_g),
        sodium_mg: sc(IDX_SODIUM), potassium_mg: sc(IDX_POTASSIUM), unmeasured_nutrients_count: itemUnmeasured,
      });
    }

    const totals = {} as Record<NutrientKey, number | null>;
    const nutrients = new Array<NutrientDetail>(NUTRIENT_COUNT);
    const gaps: UnmeasuredGapEntry[] = [];
    const totalItems = resolvedItems.length;

    for (let k = 0; k < NUTRIENT_COUNT; k += 1) {
      const key = NUTRIENT_KEYS[k];
      const m = measured[k], u = unmeasured[k];
      const val = m === 0 ? null : roundNutrientByIdx(sums[k], k);
      totals[key] = val;
      nutrients[k] = makeNutrientDetail(key, this.driList[k], val, m, u);
      if (totalItems > 0 && u > 0) {
        gaps.push({ key, name_zh: this.driList[k].name_zh, unmeasured_items_count: u, measured_items_count: m, total_items: totalItems, is_completely_unmeasured: m === 0 });
      }
    }

    const highlights = nutrients
      .filter((n) => n.group !== 'macro' && n.direction === 'higher_better' && n.dri_pct !== null && n.dri_pct >= 20)
      .sort((a, b) => (b.dri_pct ?? 0) - (a.dri_pct ?? 0))
      .slice(0, 8);

    const cautions: string[] = [];
    const na = nutrients[IDX_SODIUM];
    if (na.dri_pct !== null) {
      if (na.dri_pct >= 100) cautions.push(`本餐钠含量达 ${na.value}mg（已达成人每日参考值 ${na.dri_pct}%），请注意当日控盐与补钾。`);
      else if (na.dri_pct >= 50) cautions.push(`本餐钠含量达 ${na.value}mg（约占成人每日参考值 ${na.dri_pct}%），建议其余餐次清淡少盐。`);
    }
    const sf = nutrients[IDX_SAT_FAT];
    if (sf.dri_pct !== null && sf.dri_pct >= 60) cautions.push(`本餐饱和脂肪 ${sf.value}g（约占成人每日参考上限 ${sf.dri_pct}%）。`);
    for (const n of nutrients) {
      if (n.exceeds_ul && n.ul !== null && n.value !== null) cautions.push(`本餐${n.name_zh}（${n.value}${n.unit}）已超过成人每日可耐受最高摄入量 UL（${n.ul}${n.unit}）。`);
    }
    if (gaps.length > 0) cautions.push(`本餐有 ${gaps.length} 项营养素在部分或全部食材中缺少实测值，相关汇总仅计入已测食材（见 unmeasured_summary）。`);

    return {
      item_count: totalItems, total_grams: roundTo(totalGrams, 1), items: resolvedItems, unresolved_items: unresolvedItems,
      totals, nutrients, total_kcal: totals.kcal, total_kj: totals.kj,
      total_macros: { protein_g: totals.protein_g, fat_g: totals.fat_g, carbs_g: totals.carbs_g, fiber_g: totals.fiber_g, net_carbs_g: totals.net_carbs_g, sugar_g: totals.sugar_g },
      macro_energy_pct: calcMacroEnergyPct(totals.protein_g, totals.fat_g, totals.carbs_g),
      protein_per_100kcal: calcProteinPer100kcal(totals.protein_g, totals.kcal),
      highlights, cautions,
      unmeasured_summary: {
        nutrients_with_gaps_count: gaps.length, nutrients_with_gaps: gaps,
        note_zh: gaps.length === 0 ? (totalItems === 0 ? '尚未加入任何食材。' : '本餐全部 37 项营养素均在所有食材中有实测数据。') : `共 ${gaps.length} 项营养素存在缺失（null 未计作 0），合计值仅反映已测食材的已知下限。`,
      },
    };
  }

  public listEvidenceTopics(filter?: EvidenceFilter): EvidenceTopicSummary[] {
    let topics = [...this.evidenceIndex.topics];
    if (filter?.audience) topics = topics.filter((t) => t.target_audiences.includes(filter.audience!));
    if (filter?.nutrient) topics = topics.filter((t) => t.related_nutrients.includes(filter.nutrient!));
    if (filter?.category) topics = topics.filter((t) => t.related_categories.includes(filter.category!));
    if (filter?.keyword?.trim()) {
      const slugs = new Set(this.searchEvidenceTopics(filter.keyword).map((h) => h.topic.slug));
      topics = topics.filter((t) => slugs.has(t.slug));
    }
    return topics;
  }

  public getEvidenceTopic(slug: string): EvidenceTopicDetail | null {
    const clean = (slug ?? '').trim().toLowerCase();
    if (!clean) return null;
    for (const [k, d] of this.evidenceTopics) if (k.toLowerCase() === clean) return d;
    return null;
  }

  public searchEvidenceTopics(query: string): EvidenceSearchHit[] {
    const norm = normalizeQuery(query ?? '');
    if (!norm) return this.evidenceIndex.topics.map((topic) => ({ topic, score: 1 }));
    const tokens = norm.split(' ').filter(Boolean);
    const hits: EvidenceSearchHit[] = [];
    for (const topic of this.evidenceIndex.topics) {
      const d = this.evidenceTopics.get(topic.slug);
      const title = topic.title.toLowerCase(), sub = topic.subtitle.toLowerCase(), slug = topic.slug.toLowerCase();
      const tldr = topic.tldr.join(' ').toLowerCase(), nut = topic.related_nutrients.join(' ').toLowerCase();
      const extra = d
        ? [d.population_scope_zh ?? '', d.self_adjustment_zh ?? '', ...(d.limitations_zh ?? []), ...d.mechanisms.map((m) => `${m.heading} ${m.body}`), ...d.practical_tips.map((p) => `${p.action} ${p.detail}`), ...d.myths_busted.map((b) => `${b.myth} ${b.reality}`), ...d.food_examples.map((f) => `${f.name_zh} ${f.why}`)].join(' ').toLowerCase()
        : (topic.population_scope_zh ?? '').toLowerCase();
      let score = 0, ok = true;
      for (const tok of tokens) {
        const s = slug === tok ? 100 : title.includes(tok) ? 80 : sub.includes(tok) ? 60 : tldr.includes(tok) ? 45 : nut.includes(tok) ? 40 : extra.includes(tok) ? 25 : 0;
        if (!s) { ok = false; break; }
        score += s;
      }
      if (ok && score > 0) hits.push({ topic, score });
    }
    return hits.sort((a, b) => b.score - a.score);
  }

  public getEvidenceCharter(): EvidenceCharter | null { return this.evidenceCharter ?? null; }
  public getEvidenceDisclaimer(): string { return this.evidenceIndex.disclaimer_zh || DEFAULT_DISCLAIMER_ZH; }

  public getStats(): DatasetStats {
    const by_category: Record<string, number> = {}, by_origin: Record<string, number> = {}, by_state: Record<string, number> = {}, by_source: Record<string, number> = {};
    const foods = this.searchIndex.foods;
    const total = foods.length;
    for (let i = 0; i < total; i += 1) {
      const f = foods[i].food;
      by_category[f.category] = (by_category[f.category] ?? 0) + 1;
      by_origin[f.origin] = (by_origin[f.origin] ?? 0) + 1;
      by_state[f.state] = (by_state[f.state] ?? 0) + 1;
      by_source[f.source] = (by_source[f.source] ?? 0) + 1;
    }
    const nutrient_coverage_pct = {} as Record<NutrientKey, number>;
    for (let k = 0; k < NUTRIENT_COUNT; k += 1) {
      let measured = 0;
      const col = this.matrix[k];
      for (let i = 0; i < total; i += 1) if (!Number.isNaN(col[i])) measured += 1;
      nutrient_coverage_pct[NUTRIENT_KEYS[k]] = total > 0 ? roundTo((measured / total) * 100, 1) : 0;
    }
    return { total_foods: total, by_category, by_origin, by_state, by_source, nutrient_coverage_pct, evidence_topics_count: this.evidenceIndex.topics.length, evidence_details_loaded_count: this.evidenceTopics.size };
  }
}
