import { Picker, ScrollView, Text, View } from '@tarojs/components';
import Taro, { useDidShow } from '@tarojs/taro';
import {
  NUTRIENT_KEYS,
  type FoodItem,
  type FoodOrigin,
  type FoodState,
  type NutrientKey,
  type RankingPresetId,
} from '@wholefood/core';
import { useMemo, useState } from 'react';
import { MealPlateShell } from '../../components/MealPlateShell';
import { FoodThumb } from '../../components/FoodThumb';
import { getEngine } from '../../services/engine';
import { consumePendingRankingTarget } from '../../store/navIntent';
import { usePlateStore } from '../../store/plateStore';
import {
  buildQueryString,
  formatNum,
  formatNutrientValue,
  ORIGIN_LABELS_ZH,
  REF_TYPE_LABELS,
  STATE_LABELS_ZH,
} from '../../utils/format';
import './index.scss';

const ORIGIN_TABS: Array<{ value: FoodOrigin | 'all'; label: string }> = [
  { value: 'all', label: '全部来源' },
  { value: 'plant', label: '植物性' },
  { value: 'animal', label: '动物性' },
  { value: 'fungi', label: '菌藻类' },
];

const STATE_TABS: Array<{ value: FoodState | 'all'; label: string }> = [
  { value: 'all', label: '全部' },
  { value: 'raw', label: '生鲜' },
  { value: 'cooked', label: '熟制' },
  { value: 'dried', label: '干制' },
];

const SELECTABLE_NUTRIENTS: NutrientKey[] = NUTRIENT_KEYS.filter((k) => k !== 'kj');

export default function RankingPage() {
  const engine = useMemo(() => getEngine(), []);
  const presets = useMemo(() => engine.getRankingPresets(), [engine]);
  const plate = usePlateStore();

  const [mode, setMode] = useState<'preset' | 'nutrient'>('preset');
  const [presetId, setPresetId] = useState<RankingPresetId>('high_protein_lean');
  const [nutrientKey, setNutrientKey] = useState<NutrientKey>('magnesium_mg');
  const [origin, setOrigin] = useState<FoodOrigin | 'all'>('all');
  const [foodState, setFoodState] = useState<FoodState | 'all'>('all');
  const [excludeSpices, setExcludeSpices] = useState(true);
  const [limit, setLimit] = useState(30);
  const [showMethod, setShowMethod] = useState(false);

  useDidShow(() => {
    const target = consumePendingRankingTarget();
    if (!target) return;
    if (target.presetId) {
      setMode('preset');
      setPresetId(target.presetId);
    } else if (target.nutrientKey) {
      setMode('nutrient');
      setNutrientKey(target.nutrientKey);
    }
    setLimit(30);
  });

  const plateIds = useMemo(() => new Set(plate.entries.map((e) => e.foodId)), [plate.entries]);

  const ranking = useMemo(() => {
    const criterion = mode === 'preset' ? presetId : nutrientKey;
    return engine.rankFoodsByNutrient(criterion, {
      origin: origin === 'all' ? undefined : origin,
      state: foodState === 'all' ? undefined : foodState,
      includeHerbsSpices: !excludeSpices,
      excludeCategories: excludeSpices ? ['herbs_spices'] : undefined,
      limit,
    });
  }, [engine, mode, presetId, nutrientKey, origin, foodState, excludeSpices, limit]);

  const relatedEvidence = useMemo(() => {
    const topics = engine.listEvidenceTopics({ nutrient: ranking.criterion });
    return topics[0] ?? null;
  }, [engine, ranking.criterion]);

  const pickerLabels = useMemo(
    () =>
      SELECTABLE_NUTRIENTS.map((k) => {
        const entry = engine.driData[k];
        return `${entry.name_zh} (${entry.unit})`;
      }),
    [engine],
  );

  const pickerIndex = Math.max(0, SELECTABLE_NUTRIENTS.indexOf(nutrientKey));

  const handleOpenFood = (food: FoodItem) => {
    Taro.navigateTo({
      url: `/pages/food-detail/index${buildQueryString({ id: food.id })}`,
    });
  };

  const handleAddFood = (food: FoodItem) => {
    plate.addFood(food, { portionIndex: food.portions.length > 0 ? 0 : undefined, count: 1 });
    Taro.showToast({
      title: '已加入餐盘',
      icon: 'none',
      duration: 850,
    });
  };

  const dynamicRefLine = useMemo(() => {
    const dri = ranking.dri_ref;
    if (ranking.preset?.id === 'high_protein_lean' || ranking.sort_mode === 'protein_per_100kcal') {
      return `当前参考系：中国 DRIs 2023 成人蛋白质 RNI 65g/天 · 按每 100 kcal 蛋白质密度降序（排除 ${ranking.null_excluded_count} 项未测）`;
    }
    if (ranking.preset?.id === 'low_sodium_high_potassium') {
      return '当前参考系：中国 DRIs 2023 成人钾 AI 2000mg/天 & 钠 PI-NCD ≤1500mg/天 · 筛钠 ≤100mg 按钾降序';
    }
    const ulSuffix = dri.ul !== null ? `（上限 UL ${dri.ul}${dri.unit}）` : '';
    const refLbl = REF_TYPE_LABELS[dri.ref_type] ?? dri.ref_type;
    return `当前参考系：中国 DRIs 2023 成人${dri.name_zh} ${refLbl} ${dri.adult_ref}${dri.unit}/天${ulSuffix} · 按每 100g 可食部净重${ranking.order === 'desc' ? '降序' : '升序'}`;
  }, [ranking]);

  return (
    <View className='ns-page'>
      <View className='ns-container'>
        {/* Swiss Masthead & Header */}
        <View className='ns-rk-head'>
          <View className='ns-rk-head__left'>
            <Text className='ns-masthead-coord'>
              NUTRISCOPE // 02 · NUTRIENT LEADERBOARD
            </Text>
            <Text className='ns-rk-title'>营养素反向寻源榜</Text>
          </View>
          <Picker
            mode='selector'
            range={pickerLabels}
            value={pickerIndex}
            onChange={(e) => {
              const idx = Number(e.detail.value);
              const nextKey = SELECTABLE_NUTRIENTS[idx];
              if (nextKey) {
                setMode('nutrient');
                setNutrientKey(nextKey);
                setLimit(30);
              }
            }}
          >
            <View className='ns-rk-picker'>
              <Text>自选37项 ▾</Text>
            </View>
          </Picker>
        </View>

        {/* Provenance & Dynamic DRIs 2023 Reference Strip (User Screenshot 2 Red Box) */}
        <View className='ns-rk-provenance'>
          <View className='ns-rk-prov-badges'>
            <Text className='ns-badge ns-badge--neutral ns-badge--mono ns-rk-prov-badge'>
              数据源: USDA FDC CC0 (2026-10 &amp; SR)
            </Text>
            <Text className='ns-badge ns-badge--accent ns-badge--mono ns-rk-prov-badge'>
              基准: 中国 DRIs 2023
            </Text>
          </View>
          <View className='ns-rk-prov-line'>
            <Text className='ns-rk-prov-ref num-tabular'>{dynamicRefLine}</Text>
            <Text
              className='ns-rk-prov-toggle'
              onClick={() => setShowMethod((v) => !v)}
            >
              {showMethod ? '收起口径 ▴' : '口径说明 ⓘ'}
            </Text>
          </View>
          {showMethod && (
            <View className='ns-rk-method-box'>
              <Text className='ns-rk-method-item'>
                • 原始测定溯源：美国农业部 FoodData Central 官方公开库（Foundation Foods 2026-10-29 + SR Legacy 2018-04，CC0 公共领域，776 项天然单食材）；未测项严格记为 null 并排除公示，绝不伪造为 0。
              </Text>
              <Text className='ns-rk-method-item'>
                • DRIs 百分比基准：《中国居民膳食营养素参考摄入量（2023 版）》18–49 岁轻体力成人标准（RNI 推荐量 / AI 适宜量 / PI-NCD 慢病预防参考值 / UL 可耐受最高摄入量；能量按 2000 kcal/d 折算）。
              </Text>
              <Text className='ns-rk-method-item'>
                • 排序与去噪口径：默认按每 100g 可食部净重客观排序（高蛋白低脂榜按每 100 kcal 蛋白质密度 g/100kcal 排序），默认排除干香辛料干扰。
              </Text>
            </View>
          )}
        </View>

        {/* Command Bento Console Panel */}
        <View className='ns-console-panel'>
          <ScrollView scrollX className='ns-hscroll ns-rk-presets'>
            <View className='ns-hscroll__inner'>
              {presets.map((p) => {
                const active = mode === 'preset' && presetId === p.id;
                return (
                  <Text
                    key={p.id}
                    className={`ns-rk-preset ${active ? 'ns-rk-preset--active' : ''}`}
                    onClick={() => {
                      setMode('preset');
                      setPresetId(p.id);
                      setLimit(30);
                    }}
                  >
                    {p.label_zh}
                  </Text>
                );
              })}
            </View>
          </ScrollView>

          <View className='ns-console-divider' />

          <View className='ns-rk-controls-row'>
            <View className='ns-segment ns-rk-origin'>
              {ORIGIN_TABS.map((tab) => (
                <Text
                  key={tab.value}
                  className={`ns-segment__item ${origin === tab.value ? 'ns-segment__item--active' : ''}`}
                  onClick={() => setOrigin(tab.value)}
                >
                  {tab.label}
                </Text>
              ))}
            </View>

            <View className='ns-rk-filter-row'>
              <View
                className={`ns-rk-toggle ${excludeSpices ? 'ns-rk-toggle--active' : ''}`}
                onClick={() => setExcludeSpices((v) => !v)}
              >
                <Text>{excludeSpices ? '✓ 已排除干香辛料' : '○ 包含香辛料'}</Text>
              </View>
              <View className='ns-rk-states'>
                {STATE_TABS.map((st) => (
                  <Text
                    key={st.value}
                    className={`ns-state-chip ${foodState === st.value ? 'ns-state-chip--active' : ''}`}
                    onClick={() => setFoodState(st.value)}
                  >
                    {st.label}
                  </Text>
                ))}
              </View>
            </View>
          </View>
        </View>

        {/* Active Criterion Summary */}
        <View className='ns-rk-summary-line'>
          <Text className='ns-rk-summary-title'>{ranking.criterion_name_zh}</Text>
          <Text className='ns-badge ns-badge--neutral ns-badge--mono num-tabular'>
            {`共 ${ranking.total_matched} 项 · 排除 ${ranking.null_excluded_count} 项未测`}
          </Text>
        </View>

        {/* Evidence Link Banner */}
        {relatedEvidence && (
          <View
            className='ns-rk-evidence'
            onClick={() =>
              Taro.navigateTo({
                url: `/pages/evidence-detail/index?slug=${encodeURIComponent(relatedEvidence.slug)}`,
              })
            }
          >
            <Text className='ns-rk-evidence__text'>
              {`循证延伸：${relatedEvidence.title} →`}
            </Text>
          </View>
        )}

        {/* Ranked List */}
        <View className='ns-rk-list'>
          {ranking.results.map((hit) => {
            const firstPortion = hit.food.portions[0];
            const portionVal =
              firstPortion && hit.food.per_100g[ranking.criterion] !== null
                ? ((hit.food.per_100g[ranking.criterion] ?? 0) * firstPortion.grams) / 100
                : null;
            const barWidth =
              hit.dri_pct !== null && hit.dri_pct !== undefined
                ? Math.max(4, Math.min(100, hit.dri_pct))
                : 0;
            const isTop = hit.rank <= 3;

            return (
              <View
                key={hit.food.id}
                className='ns-card ns-rk-row'
                onClick={() => handleOpenFood(hit.food)}
              >
                <View className='ns-rk-row__head'>
                  <View className='ns-rk-row__left'>
                    <Text
                      className={`ns-rk-num font-mono num-tabular ${isTop ? 'ns-rk-num--top' : ''}`}
                    >
                      {`#${String(hit.rank).padStart(2, '0')}`}
                    </Text>
                    <FoodThumb food={hit.food} size='sm' />
                    <View className='ns-rk-row__title-wrap'>
                      <Text className='ns-rk-row__name'>{hit.food.name_zh}</Text>
                      <Text className='ns-rk-row__meta'>
                        {`${ORIGIN_LABELS_ZH[hit.food.origin]} · ${STATE_LABELS_ZH[hit.food.state]}`}
                        {hit.potassium_to_sodium_ratio !== null &&
                        ranking.preset?.id === 'low_sodium_high_potassium'
                          ? ` · 钾钠比 ${hit.potassium_to_sodium_ratio}:1`
                          : ''}
                      </Text>
                    </View>
                  </View>
                  <View className='ns-rk-row__right'>
                    <Text className='ns-rk-row__val num-tabular'>
                      {ranking.sort_mode === 'protein_per_100kcal'
                        ? `${formatNum(hit.metric_value)}`
                        : formatNum(hit.value, hit.value >= 100 ? 0 : 1)}
                    </Text>
                    <Text className='ns-rk-row__unit'>
                      {ranking.sort_mode === 'protein_per_100kcal'
                        ? 'g/100kcal'
                        : `${ranking.dri_ref.unit}/100g`}
                    </Text>
                  </View>
                </View>

                <View className='ns-rk-row__bar-line'>
                  <View className='ns-bar-track ns-rk-bar'>
                    <View
                      className={`ns-bar-fill ${(hit.dri_pct ?? 0) >= 25 ? 'ns-bar-fill--rich' : 'ns-bar-fill--source'}`}
                      style={{ width: `${barWidth}%` }}
                    />
                  </View>
                  <Text className='ns-rk-dri num-tabular'>
                    {hit.dri_pct !== null ? `${hit.dri_pct.toFixed(1)}% DRI` : '—'}
                  </Text>
                </View>

                <View className='ns-rk-row__foot'>
                  <Text className='ns-rk-portion num-tabular'>
                    {firstPortion && portionVal !== null
                      ? `家常换算：${firstPortion.label_zh}(${firstPortion.grams}g) 约 ${formatNutrientValue(portionVal, ranking.dri_ref.unit)}`
                      : `每 100g 热量 ${hit.kcal_per_100g !== null ? Math.round(hit.kcal_per_100g) : '—'} kcal`}
                  </Text>
                  <View
                    className={`ns-add-btn ns-rk-add ${plateIds.has(hit.food.id) ? 'ns-add-btn--added' : ''}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      handleAddFood(hit.food);
                    }}
                  >
                    <Text>{plateIds.has(hit.food.id) ? '✓' : '+'}</Text>
                  </View>
                </View>
              </View>
            );
          })}
        </View>

        {ranking.results.length < ranking.total_matched && (
          <View
            className='ns-load-more'
            onClick={() => setLimit((n) => n + 30)}
          >
            <Text className='num-tabular'>
              {`查看更多 (${ranking.results.length} / ${ranking.total_matched})`}
            </Text>
          </View>
        )}
      </View>

      <MealPlateShell isTabPage />
    </View>
  );
}
