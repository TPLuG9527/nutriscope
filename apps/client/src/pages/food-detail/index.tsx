import { Input, ScrollView, Text, View } from '@tarojs/components';
import Taro, { useRouter } from '@tarojs/taro';
import type { NutrientDetail } from '@wholefood/core';
import { useMemo, useState } from 'react';
import { MealPlateShell } from '../../components/MealPlateShell';
import { NutrientBarRow } from '../../components/NutrientBarRow';
import { FoodThumb } from '../../components/FoodThumb';
import { getEngine } from '../../services/engine';
import { setPendingRankingTarget } from '../../store/navIntent';
import { usePlateStore } from '../../store/plateStore';
import {
  CATEGORY_LABELS_ZH,
  formatNum,
  groupNutrients,
  MEDICAL_DISCLAIMER_ZH,
  ORIGIN_LABELS_ZH,
  REF_TYPE_DESC_ZH,
  STATE_LONG_LABELS_ZH,
} from '../../utils/format';
import './index.scss';

export default function FoodDetailPage() {
  const router = useRouter();
  const engine = useMemo(() => getEngine(), []);
  const plate = usePlateStore();

  const foodId = decodeURIComponent(router.params?.id ?? 'chicken-breast-cooked');

  const [mode, setMode] = useState<'per_100g' | 'portion' | 'custom'>('per_100g');
  const [portionIdx, setPortionIdx] = useState(0);
  const [customGrams, setCustomGrams] = useState(100);

  const detail = useMemo(() => {
    const resolved = engine.resolveFood(foodId);
    if (!resolved) return null;
    if (mode === 'per_100g') {
      return engine.getFoodDetail(resolved.idx.food.id, 100);
    }
    if (mode === 'portion' && resolved.idx.food.portions[portionIdx]) {
      return engine.getFoodDetail(resolved.idx.food.id, { portionIndex: portionIdx, count: 1 });
    }
    const safeGrams = Number.isFinite(customGrams) && customGrams > 0 ? customGrams : 100;
    return engine.getFoodDetail(resolved.idx.food.id, safeGrams);
  }, [engine, foodId, mode, portionIdx, customGrams]);

  const relatedTopics = useMemo(() => {
    if (!detail) return [];
    return engine.listEvidenceTopics({ category: detail.food.category }).slice(0, 2);
  }, [engine, detail]);

  if (!detail) {
    return (
      <View className='ns-page ns-page--detail'>
        <View className='ns-card ns-notfound'>
          <Text className='ns-notfound__title'>未找到对应原型食物</Text>
          <Text
            className='ns-section-link'
            onClick={() => Taro.switchTab({ url: '/pages/index/index' })}
          >
            ← 返回首页检索
          </Text>
        </View>
      </View>
    );
  }

  const { food, portion_used, scaled, derived, scaled_nutrients, highlights, cautions, unmeasured_nutrients } = detail;
  const groups = groupNutrients(scaled_nutrients);

  const handleAddToPlate = () => {
    if (mode === 'portion' && food.portions[portionIdx]) {
      plate.addFood(food, { portionIndex: portionIdx, count: 1 });
    } else if (mode === 'custom') {
      plate.addFood(food, { grams: customGrams > 0 ? customGrams : 100, count: 1 });
    } else {
      plate.addFood(food, { grams: 100, count: 1 });
    }
    Taro.showToast({
      title: `已加入 ${food.name_zh} (${portion_used.grams}g)`,
      icon: 'none',
      duration: 1300,
    });
  };

  const handleInspectNutrientRanking = (n: NutrientDetail) => {
    if (n.key === 'kj') return;
    setPendingRankingTarget({ nutrientKey: n.key });
    Taro.switchTab({ url: '/pages/ranking/index' });
  };

  return (
    <View className='ns-page ns-page--detail'>
      <View className='ns-container'>
        {/* Top Metadata & Back Bar */}
        <View className='ns-fd-topbar'>
          <Text
            className='ns-fd-back'
            onClick={() => {
              const pages = Taro.getCurrentPages();
              if (pages.length > 1) {
                Taro.navigateBack();
              } else {
                Taro.switchTab({ url: '/pages/index/index' });
              }
            }}
          >
            ← 返回
          </Text>
          <Text className='ns-badge ns-badge--neutral ns-badge--mono'>
            {`USDA #${food.fdc_id} · CC0`}
          </Text>
        </View>

        {/* Hero Title, Specimen Photo & State Badges */}
        <View className='ns-fd-header'>
          <View className='ns-fd-header__row'>
            <View className='ns-fd-header__main'>
              <Text className='ns-fd-title'>{food.name_zh}</Text>
              <Text className='ns-fd-en'>{food.name_en}</Text>
              {food.aliases_zh.length > 0 && (
                <Text className='ns-fd-alias'>{`常见别名：${food.aliases_zh.join(' / ')}`}</Text>
              )}
            </View>
            <FoodThumb food={food} size='lg' />
          </View>
          <View className='ns-fd-badges'>
            <Text className='ns-badge ns-badge--neutral'>
              {`${ORIGIN_LABELS_ZH[food.origin]} · ${CATEGORY_LABELS_ZH[food.category]}`}
            </Text>
            <Text className='ns-badge ns-badge--neutral'>
              {STATE_LONG_LABELS_ZH[food.state]}
            </Text>
            <Text className='ns-badge ns-badge--accent num-tabular'>
              {`可食部 ${food.edible_ratio}%`}
            </Text>
          </View>
        </View>

        {/* Portion Switcher Card */}
        <View className='ns-card ns-fd-portion-card'>
          <View className='ns-segment'>
            <Text
              className={`ns-segment__item ${mode === 'per_100g' ? 'ns-segment__item--active' : ''}`}
              onClick={() => setMode('per_100g')}
            >
              每 100g 标准值
            </Text>
            <Text
              className={`ns-segment__item ${mode === 'portion' ? 'ns-segment__item--active' : ''}`}
              onClick={() => setMode('portion')}
            >
              家常份量估算
            </Text>
            <Text
              className={`ns-segment__item ${mode === 'custom' ? 'ns-segment__item--active' : ''}`}
              onClick={() => setMode('custom')}
            >
              自定义克数
            </Text>
          </View>

          {mode === 'portion' && food.portions.length > 0 && (
            <ScrollView scrollX className='ns-hscroll ns-fd-portion-scroll'>
              <View className='ns-hscroll__inner'>
                {food.portions.map((p, idx) => (
                  <View
                    key={`${p.label_zh}_${idx}`}
                    className={`ns-pbtn ${portionIdx === idx ? 'ns-pbtn--active' : ''}`}
                    onClick={() => setPortionIdx(idx)}
                  >
                    <Text className='ns-pbtn__label'>{p.label_zh}</Text>
                    <Text className='ns-pbtn__g num-tabular'>{`${p.grams}g`}</Text>
                  </View>
                ))}
              </View>
            </ScrollView>
          )}

          {mode === 'custom' && (
            <View className='ns-fd-stepper'>
              <Text
                className='ns-step-btn'
                onClick={() => setCustomGrams((g) => Math.max(5, g - 10))}
              >
                −10
              </Text>
              <Input
                type='digit'
                className='ns-step-input num-tabular'
                value={String(customGrams)}
                onInput={(e) => {
                  const val = Number(e.detail.value);
                  if (Number.isFinite(val) && val > 0 && val <= 5000) {
                    setCustomGrams(val);
                  }
                }}
              />
              <Text className='ns-step-unit'>g</Text>
              <Text
                className='ns-step-btn'
                onClick={() => setCustomGrams((g) => Math.min(5000, g + 10))}
              >
                +10
              </Text>
              <Text
                className='ns-step-btn'
                onClick={() => setCustomGrams((g) => Math.min(5000, g + 50))}
              >
                +50
              </Text>
            </View>
          )}
        </View>

        {/* Macro Hero Summary Card */}
        <View className='ns-card ns-fd-macro-card'>
          <View className='ns-fd-macro-head'>
            <View>
              <View className='ns-fd-kcal-row'>
                <Text className='ns-fd-kcal num-tabular'>
                  {scaled.kcal !== null ? Math.round(scaled.kcal) : '—'}
                </Text>
                <Text className='ns-fd-kcal-unit'>kcal</Text>
              </View>
              <Text className='ns-fd-kj num-tabular'>
                {`${scaled.kj !== null ? Math.round(scaled.kj) : '—'} kJ · 当前计重 ${portion_used.grams}g (${portion_used.label_zh})`}
              </Text>
            </View>
            <View className='ns-fd-cta' onClick={handleAddToPlate}>
              <Text>+ 加入估算餐盘</Text>
            </View>
          </View>

          {/* Macro energy ratio bar */}
          <View className='ns-macro-bar'>
            <View
              className='ns-macro-bar__seg ns-macro-bar__seg--protein'
              style={{ width: `${derived.macro_energy_pct.protein}%` }}
            />
            <View
              className='ns-macro-bar__seg ns-macro-bar__seg--carbs'
              style={{ width: `${derived.macro_energy_pct.carbs}%` }}
            />
            <View
              className='ns-macro-bar__seg ns-macro-bar__seg--fat'
              style={{ width: `${derived.macro_energy_pct.fat}%` }}
            />
          </View>
          <View className='ns-fd-macro-legend num-tabular'>
            <View className='ns-legend-item'>
              <View className='ns-legend-dot ns-legend-dot--protein' />
              <Text>{`蛋白 ${derived.macro_energy_pct.protein}%`}</Text>
            </View>
            <View className='ns-legend-item'>
              <View className='ns-legend-dot ns-legend-dot--carbs' />
              <Text>{`碳水 ${derived.macro_energy_pct.carbs}%`}</Text>
            </View>
            <View className='ns-legend-item'>
              <View className='ns-legend-dot ns-legend-dot--fat' />
              <Text>{`脂肪 ${derived.macro_energy_pct.fat}%`}</Text>
            </View>
          </View>

          {/* Swiss 3-column KPI grid */}
          <View className='ns-fd-kpi-grid'>
            <View className='ns-fd-kpi-cell'>
              <Text className='ns-fd-kpi-label'>蛋白密度</Text>
              <Text className='ns-fd-kpi-val ns-fd-kpi-val--p num-tabular'>
                {derived.protein_per_100kcal !== null
                  ? `${formatNum(derived.protein_per_100kcal)} g`
                  : '—'}
              </Text>
              <Text className='ns-fd-kpi-sub num-tabular'>
                {`每100kcal · ${formatNum(scaled.protein_g)}g`}
              </Text>
            </View>
            <View className='ns-fd-kpi-cell'>
              <Text className='ns-fd-kpi-label'>净碳水</Text>
              <Text className='ns-fd-kpi-val ns-fd-kpi-val--c num-tabular'>
                {scaled.net_carbs_g !== null ? `${formatNum(scaled.net_carbs_g)} g` : '—'}
              </Text>
              <Text className='ns-fd-kpi-sub num-tabular'>
                {`总碳${formatNum(scaled.carbs_g)} · 纤${scaled.fiber_g === null ? '未测' : `${formatNum(scaled.fiber_g)}g`}`}
              </Text>
            </View>
            <View className='ns-fd-kpi-cell'>
              <Text className='ns-fd-kpi-label'>脂肪结构</Text>
              <Text className='ns-fd-kpi-val ns-fd-kpi-val--f num-tabular'>
                {scaled.fat_g !== null ? `${formatNum(scaled.fat_g)} g` : '—'}
              </Text>
              <Text className='ns-fd-kpi-sub num-tabular'>
                {`饱和 ${formatNum(scaled.saturated_fat_g)}g`}
              </Text>
            </View>
          </View>
        </View>

        {/* Auto Highlights */}
        {highlights.length > 0 && (
          <View className='ns-fd-highlights'>
            <Text className='ns-fd-mini-label'>营养亮点（≥15% DRIs 2023）</Text>
            <View className='ns-fd-hl-wrap'>
              {highlights.map((h) => (
                <Text
                  key={h.key}
                  className='ns-badge ns-badge--accent num-tabular'
                  onClick={() => handleInspectNutrientRanking(h)}
                >
                  {`${h.name_zh} ${h.dri_pct !== null ? Math.round(h.dri_pct) : 0}%`}
                </Text>
              ))}
            </View>
          </View>
        )}

        {/* Neutral Clinical Cautions */}
        {cautions.length > 0 && (
          <View className='ns-fd-cautions'>
            {cautions.map((c) => (
              <View key={c} className='ns-fd-caution-row'>
                <Text className='ns-fd-caution-text'>{c}</Text>
              </View>
            ))}
          </View>
        )}

        {/* Full 37 Micronutrients Table — ZERO PAYWALL */}
        <View className='ns-card ns-fd-table'>
          <View className='ns-fd-table__head'>
            <View>
              <Text className='ns-fd-table__title'>全量 37 项营养素明细</Text>
              <Text className='ns-fd-table__sub'>
                100% 免费开源 · 点击任意营养素可反查排行榜
              </Text>
            </View>
            <Text className='ns-badge ns-badge--neutral num-tabular'>
              {`当前 ${portion_used.grams}g`}
            </Text>
          </View>

          {groups.map((group) => (
            <View key={group.key} className='ns-fd-group'>
              <View className='ns-fd-group__head'>
                <Text className='ns-fd-group__title'>
                  {`${group.title} (${group.items.length})`}
                </Text>
                <Text className='ns-fd-group__sub'>{group.subtitle}</Text>
              </View>
              <View>
                {group.items.map((n) => (
                  <NutrientBarRow
                    key={n.key}
                    detail={n}
                    onSelect={handleInspectNutrientRanking}
                  />
                ))}
              </View>
            </View>
          ))}

          <View className='ns-fd-table__foot'>
            <Text className='ns-fd-ref-note'>{REF_TYPE_DESC_ZH}</Text>
            {unmeasured_nutrients.length > 0 && (
              <Text className='ns-fd-ref-note'>
                {`说明：虚线空轨 +「未测」表示源库未测定该项（null），共 ${unmeasured_nutrients.length} 项，绝不等同于 0。`}
              </Text>
            )}
          </View>
        </View>

        {/* Context Link to Evidence Topics */}
        {relatedTopics.length > 0 && (
          <View className='ns-fd-ev-section'>
            <Text className='ns-fd-mini-label'>延伸循证专题</Text>
            {relatedTopics.map((t) => (
              <View
                key={t.slug}
                className='ns-card ns-fd-ev-card'
                onClick={() =>
                  Taro.navigateTo({
                    url: `/pages/evidence-detail/index?slug=${encodeURIComponent(t.slug)}`,
                  })
                }
              >
                <View className='ns-fd-ev-card__left'>
                  <Text className='ns-fd-ev-card__title'>{t.title}</Text>
                  <Text className='ns-fd-ev-card__meta font-mono'>
                    {`${t.read_minutes} min · ${t.citation_count} 篇核验文献`}
                  </Text>
                </View>
                <Text className='ns-section-link'>阅读 →</Text>
              </View>
            ))}
          </View>
        )}

        <View className='ns-fd-disclaimer'>
          <Text className='ns-fd-disclaimer__text'>{MEDICAL_DISCLAIMER_ZH}</Text>
        </View>
      </View>

      <MealPlateShell isTabPage={false} />
    </View>
  );
}
