import { Picker, ScrollView, Text, View } from '@tarojs/components';
import Taro, { useDidShow, useShareAppMessage, useShareTimeline } from '@tarojs/taro';
import { NUTRIENT_KEYS, type FoodItem, type FoodOrigin, type FoodState, type NutrientKey, type RankingPresetId } from '@wholefood/core';
import { useCallback, useMemo, useState } from 'react';
import { FoodThumb } from '../../components/FoodThumb';
import { MealPlateShell } from '../../components/MealPlateShell';
import { getEngine } from '../../services/engine';
import { consumePendingRankingTarget } from '../../store/navIntent';
import { usePlateStore } from '../../store/plateStore';
import { buildQueryString, formatNum, formatNutrientValue, ORIGIN_LABELS_ZH, REF_TYPE_LABELS, STATE_LABELS_ZH } from '../../utils/format';
import './index.scss';

const ORIGIN_TABS: Array<{ value: FoodOrigin | 'all'; label: string }> = [
  { value: 'all', label: '全部来源' }, { value: 'plant', label: '植物性' }, { value: 'animal', label: '动物性' }, { value: 'fungi', label: '菌藻类' },
];
const STATE_TABS: Array<{ value: FoodState | 'all'; label: string }> = [
  { value: 'all', label: '全部' }, { value: 'raw', label: '生鲜' }, { value: 'cooked', label: '熟制' }, { value: 'dried', label: '干制' },
];
const SELECTABLE_NUTRIENTS: NutrientKey[] = NUTRIENT_KEYS.filter((k) => k !== 'kj');

export default function RankingPage() {
  const engine = useMemo(() => getEngine(), []);
  const datasetStats = useMemo(() => engine.getStats(), [engine]);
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
    if (target.presetId) { setMode('preset'); setPresetId(target.presetId); }
    else if (target.nutrientKey) { setMode('nutrient'); setNutrientKey(target.nutrientKey); }
    setLimit(30);
  });

  const ranking = useMemo(() => engine.rankFoodsByNutrient(mode === 'preset' ? presetId : nutrientKey, {
    origin: origin === 'all' ? undefined : origin,
    state: foodState === 'all' ? undefined : foodState,
    includeHerbsSpices: !excludeSpices,
    excludeCategories: excludeSpices ? ['herbs_spices'] : undefined,
    limit,
  }), [engine, mode, presetId, nutrientKey, origin, foodState, excludeSpices, limit]);

  const relatedEvidence = useMemo(() => engine.listEvidenceTopics({ nutrient: ranking.criterion })[0] ?? null, [engine, ranking.criterion]);

  useShareAppMessage(() => ({
    title: `${ranking.criterion_name_zh} · 透食镜天然食物营养排行榜`,
    path: '/pages/ranking/index',
  }));
  useShareTimeline(() => ({
    title: `${ranking.criterion_name_zh} · 透食镜 37 项营养素免费寻源榜`,
  }));
  const pickerLabels = useMemo(() => SELECTABLE_NUTRIENTS.map((k) => `${engine.driData[k].name_zh} (${engine.driData[k].unit})`), [engine]);
  const pickerIndex = Math.max(0, SELECTABLE_NUTRIENTS.indexOf(nutrientKey));

  const handleOpenFood = useCallback((food: FoodItem) => {
    Taro.navigateTo({ url: `/pages/food-detail/index${buildQueryString({ id: food.id })}` });
  }, []);
  const handleAddFood = useCallback((food: FoodItem) => {
    plate.addFood(food, { portionIndex: food.portions.length > 0 ? 0 : undefined, count: 1 });
    Taro.showToast({ title: '已加入餐盘', icon: 'none', duration: 850 });
  }, [plate.addFood]);

  const dynamicRefLine = useMemo(() => {
    const d = ranking.dri_ref;
    if (ranking.preset?.id === 'high_protein_lean' || ranking.sort_mode === 'protein_per_100kcal') {
      return `当前参考系：中国 DRIs 2023 成人蛋白质 RNI 65g/天 · 按每 100 kcal 蛋白质密度降序（排除 ${ranking.null_excluded_count} 项未测）`;
    }
    if (ranking.preset?.id === 'low_sodium_high_potassium') {
      return '当前参考系：中国 DRIs 2023 成人钾 AI 2000mg/天 & 钠 PI-NCD ≤1500mg/天 · 筛钠 ≤100mg 按钾降序';
    }
    return `当前参考系：中国 DRIs 2023 成人${d.name_zh} ${REF_TYPE_LABELS[d.ref_type] ?? d.ref_type} ${d.adult_ref}${d.unit}/天${d.ul !== null ? `（上限 UL ${d.ul}${d.unit}）` : ''} · 按每 100g 可食部净重${ranking.order === 'desc' ? '降序' : '升序'}`;
  }, [ranking]);

  return (
    <View className='ns-page'>
      <View className='ns-container'>
        <View className='ns-rk-head'>
          <View className='ns-rk-head__left'>
            <Text className='ns-masthead-coord'>NUTRISCOPE // 02 · NUTRIENT LEADERBOARD</Text>
            <Text className='ns-rk-title'>营养素反向寻源榜</Text>
          </View>
          <Picker mode='selector' range={pickerLabels} value={pickerIndex} onChange={(e) => {
            const nextKey = SELECTABLE_NUTRIENTS[Number(e.detail.value)];
            if (nextKey) { setMode('nutrient'); setNutrientKey(nextKey); setLimit(30); }
          }}>
            <View className='ns-rk-picker'><Text>自选37项 ▾</Text></View>
          </Picker>
        </View>

        <View className='ns-prov-shell ns-rk-provenance'>
          <View className='ns-rk-prov-badges'>
            <Text className='ns-badge ns-badge--neutral ns-badge--mono ns-rk-prov-badge'>数据源: USDA (CC0) · MEXT 八订 (CC-BY-4.0)</Text>
            <Text className='ns-badge ns-badge--accent ns-badge--mono ns-rk-prov-badge'>基准: 中国 DRIs 2023</Text>
          </View>
          <View className='ns-rk-prov-line'>
            <Text className='ns-rk-prov-ref num-tabular'>{dynamicRefLine}</Text>
            <Text className='ns-prov-toggle' onClick={() => setShowMethod((v) => !v)}>{showMethod ? '收起口径 ▴' : '口径说明 ⓘ'}</Text>
          </View>
          {showMethod && (
            <View className='ns-rk-method-box'>
              <Text className='ns-rk-method-item'>{`• 原始测定溯源：USDA FoodData Central（Foundation Foods 2026-10-29 + SR Legacy 2018-04，CC0-1.0）及日本文部科学省《食品标准成分表（八订）》2023 增补版（errata 2026-03-27，CC-BY-4.0），合计 ${datasetStats.total_foods} 项天然单食材；未测项与 Tr 痕量严格记为 null 并排除公示，绝不伪造为 0。`}</Text>
              <Text className='ns-rk-method-item'>• DRIs 百分比基准：《中国居民膳食营养素参考摄入量（2023 版）》18–49 岁轻体力成人标准（RNI 推荐量 / AI 适宜量 / PI-NCD 慢病预防参考值 / UL 可耐受最高摄入量；能量按 2000 kcal/d 折算）。</Text>
              <Text className='ns-rk-method-item'>• 排序与去噪口径：默认按每 100g 可食部净重客观排序（高蛋白低脂榜按每 100 kcal 蛋白质密度 g/100kcal 排序），默认排除干香辛料干扰。</Text>
            </View>
          )}
        </View>

        <View className='ns-console-panel'>
          <ScrollView scrollX className='ns-hscroll'>
            <View className='ns-hscroll__inner'>
              {presets.map((p) => (
                <Text key={p.id} className={`ns-rk-preset ${mode === 'preset' && presetId === p.id ? 'ns-rk-preset--active' : ''}`}
                  onClick={() => { setMode('preset'); setPresetId(p.id); setLimit(30); }}>{p.label_zh}</Text>
              ))}
            </View>
          </ScrollView>
          <View className='ns-console-divider' />
          <View className='ns-rk-controls-row'>
            <View className='ns-segment ns-rk-origin'>
              {ORIGIN_TABS.map((t) => (
                <Text key={t.value} className={`ns-segment__item ${origin === t.value ? 'ns-segment__item--active' : ''}`}
                  onClick={() => setOrigin(t.value)}>{t.label}</Text>
              ))}
            </View>
            <View className='ns-rk-filter-row'>
              <View className={`ns-rk-toggle ${excludeSpices ? 'ns-rk-toggle--active' : ''}`} onClick={() => setExcludeSpices((v) => !v)}>
                <Text>{excludeSpices ? '✓ 已排除干香辛料' : '○ 包含香辛料'}</Text>
              </View>
              <View className='ns-rk-states'>
                {STATE_TABS.map((st) => (
                  <Text key={st.value} className={`ns-state-chip ${foodState === st.value ? 'ns-state-chip--active' : ''}`}
                    onClick={() => setFoodState(st.value)}>{st.label}</Text>
                ))}
              </View>
            </View>
          </View>
        </View>

        <View className='ns-rk-summary-line'>
          <Text className='ns-rk-summary-title'>{ranking.criterion_name_zh}</Text>
          <Text className='ns-badge ns-badge--neutral ns-badge--mono num-tabular'>{`共 ${ranking.total_matched} 项 · 排除 ${ranking.null_excluded_count} 项未测`}</Text>
        </View>
        {relatedEvidence && (
          <View className='ns-rk-evidence' onClick={() => Taro.navigateTo({ url: `/pages/evidence-detail/index?slug=${encodeURIComponent(relatedEvidence.slug)}` })}>
            <Text className='ns-rk-evidence__text'>{`循证延伸：${relatedEvidence.title} →`}</Text>
          </View>
        )}

        <View className='ns-rk-list'>
          {ranking.results.map((hit) => {
            const p0 = hit.food.portions[0];
            const pVal = p0 && hit.food.per_100g[ranking.criterion] !== null ? ((hit.food.per_100g[ranking.criterion] ?? 0) * p0.grams) / 100 : null;
            const w = hit.dri_pct !== null && hit.dri_pct !== undefined ? Math.max(4, Math.min(100, hit.dri_pct)) : 0;
            const added = plate.idSet.has(hit.food.id);
            return (
              <View key={hit.food.id} className='ns-card ns-rk-row' onClick={() => handleOpenFood(hit.food)}>
                <View className='ns-rk-row__head'>
                  <View className='ns-rk-row__left'>
                    <Text className={`ns-rk-num font-mono num-tabular ${hit.rank <= 3 ? 'ns-rk-num--top' : ''}`}>{`#${String(hit.rank).padStart(2, '0')}`}</Text>
                    <FoodThumb food={hit.food} size='sm' />
                    <View className='ns-rk-row__title-wrap'>
                      <Text className='ns-rk-row__name'>{hit.food.name_zh}</Text>
                      <Text className='ns-rk-row__meta'>
                        {`${ORIGIN_LABELS_ZH[hit.food.origin]} · ${STATE_LABELS_ZH[hit.food.state]}`}
                        {hit.potassium_to_sodium_ratio !== null && ranking.preset?.id === 'low_sodium_high_potassium' ? ` · 钾钠比 ${hit.potassium_to_sodium_ratio}:1` : ''}
                      </Text>
                    </View>
                  </View>
                  <View className='ns-rk-row__right'>
                    <Text className='ns-rk-row__val num-tabular'>
                      {ranking.sort_mode === 'protein_per_100kcal' ? `${formatNum(hit.metric_value)}` : formatNum(hit.value, hit.value >= 100 ? 0 : 1)}
                    </Text>
                    <Text className='ns-rk-row__unit'>{ranking.sort_mode === 'protein_per_100kcal' ? 'g/100kcal' : `${ranking.dri_ref.unit}/100g`}</Text>
                  </View>
                </View>
                <View className='ns-rk-row__bar-line'>
                  <View className='ns-bar-track ns-rk-bar'><View className={`ns-bar-fill ${(hit.dri_pct ?? 0) >= 25 ? 'ns-bar-fill--rich' : 'ns-bar-fill--source'}`} style={{ width: `${w}%` }} /></View>
                  <Text className='ns-rk-dri num-tabular'>{hit.dri_pct !== null ? `${hit.dri_pct.toFixed(1)}% DRI` : '—'}</Text>
                </View>
                <View className='ns-rk-row__foot'>
                  <Text className='ns-rk-portion num-tabular'>
                    {p0 && pVal !== null ? `家常换算：${p0.label_zh}(${p0.grams}g) 约 ${formatNutrientValue(pVal, ranking.dri_ref.unit)}` : `每 100g 热量 ${hit.kcal_per_100g !== null ? Math.round(hit.kcal_per_100g) : '—'} kcal`}
                  </Text>
                  <View className={`ns-add-btn ns-rk-add ${added ? 'ns-add-btn--added' : ''}`} onClick={(e) => { e.stopPropagation(); handleAddFood(hit.food); }}>
                    <Text>{added ? '✓' : '+'}</Text>
                  </View>
                </View>
              </View>
            );
          })}
        </View>
        {ranking.results.length < ranking.total_matched && (
          <View className='ns-load-more' onClick={() => setLimit((n) => n + 30)}>
            <Text className='num-tabular'>{`查看更多 (${ranking.results.length} / ${ranking.total_matched})`}</Text>
          </View>
        )}
      </View>
      <MealPlateShell isTabPage />
    </View>
  );
}
