import { Input, ScrollView, Text, View } from '@tarojs/components';
import Taro from '@tarojs/taro';
import { useMemo, useState } from 'react';
import { getEngine } from '../services/engine';
import { usePlateStore } from '../store/plateStore';
import {
  buildQueryString,
  formatNum,
  groupNutrients,
  REF_TYPE_DESC_ZH,
  STATE_LABELS_ZH,
} from '../utils/format';
import { NutrientBarRow } from './NutrientBarRow';
import { FoodThumb } from './FoodThumb';
import './MealPlateShell.scss';

interface MealPlateShellProps {
  /** Whether current page hosts the bottom TabBar (adjusts floating pill offset on H5) */
  isTabPage?: boolean;
}

const MULTIPLIERS = [0.5, 1, 1.5, 2];

export function MealPlateShell({ isTabPage = false }: MealPlateShellProps) {
  const plate = usePlateStore();
  const [showAllNutrients, setShowAllNutrients] = useState(false);

  const estimate = useMemo(() => {
    if (plate.entries.length === 0) return null;
    const engine = getEngine();
    return engine.estimateMeal(
      plate.entries.map((e) => ({
        foodId: e.foodId,
        portionIndex: e.portionIndex,
        grams: e.grams,
        count: e.count,
      })),
    );
  }, [plate.entries]);

  if (plate.entries.length === 0 || !estimate) {
    return null;
  }

  const engine = getEngine();
  const grouped = groupNutrients(estimate.nutrients);
  const microHighlightList = estimate.nutrients
    .filter((n) => n.group === 'vitamin' || n.group === 'mineral' || n.key === 'omega3_g' || n.key === 'fiber_g')
    .sort((a, b) => (b.dri_pct ?? -1) - (a.dri_pct ?? -1));

  const pillClass = `ns-plate-pill ${isTabPage ? 'ns-plate-pill--tab' : 'ns-plate-pill--detail'}`;

  return (
    <>
      {!plate.drawerOpen && (
        <View className={pillClass} onClick={plate.openDrawer}>
          <View className='ns-plate-pill__left'>
            <Text className='ns-plate-pill__plus'>+</Text>
            <Text className='ns-plate-pill__title'>
              {`餐盘快算 · ${estimate.item_count} 项`}
            </Text>
          </View>
          <View className='ns-plate-pill__right'>
            <Text className='ns-plate-pill__num num-tabular'>
              {`${estimate.total_kcal !== null ? Math.round(estimate.total_kcal) : '—'} kcal · P ${formatNum(estimate.total_macros.protein_g)}g`}
            </Text>
            <Text className='ns-plate-pill__arrow'>▲</Text>
          </View>
        </View>
      )}

      {plate.drawerOpen && (
        <View className='ns-drawer-mask' onClick={plate.closeDrawer}>
          <View
            className='ns-drawer-sheet'
            onClick={(e) => e.stopPropagation()}
          >
            <View className='ns-drawer-handle-wrap' onClick={plate.closeDrawer}>
              <View className='ns-drawer-handle' />
            </View>

            <View className='ns-drawer-header'>
              <View>
                <Text className='ns-drawer-title'>本餐原型营养快算</Text>
                <Text className='ns-drawer-sub'>无痕即时计算 · 不存每日打卡日记 · 零记录负担</Text>
              </View>
              <View className='ns-drawer-actions'>
                <View className='ns-drawer-clear' onClick={plate.clear}>
                  <Text>清空餐盘</Text>
                </View>
                <View className='ns-drawer-close' onClick={plate.closeDrawer}>
                  <Text>收起</Text>
                </View>
              </View>
            </View>

            <ScrollView scrollY className='ns-drawer-scroll'>
              {/* Item list with portion selector & multiplier */}
              <View className='ns-card ns-drawer-items'>
                {plate.entries.map((entry, idx) => {
                  const item = estimate.items[idx];
                  const detail = engine.resolveFood(entry.foodId);
                  if (!item || !detail) return null;
                  const food = detail.idx.food;
                  return (
                    <View key={entry.id} className='ns-pitem'>
                      <View className='ns-pitem__head'>
                        <View
                          className='ns-pitem__name-wrap'
                          onClick={() => {
                            plate.closeDrawer();
                            Taro.navigateTo({
                              url: `/pages/food-detail/index${buildQueryString({ id: food.id })}`,
                            });
                          }}
                        >
                          <FoodThumb food={food} size='xs' />
                          <Text className='ns-pitem__name'>{item.name_zh}</Text>
                          <Text className='ns-badge ns-badge--neutral ns-pitem__state'>
                            {STATE_LABELS_ZH[item.state]}
                          </Text>
                        </View>
                        <View className='ns-pitem__right'>
                          <Text className='ns-pitem__kcal num-tabular'>
                            {item.kcal !== null ? `${Math.round(item.kcal)} kcal` : '—'}
                          </Text>
                          <View
                            className='ns-pitem__remove'
                            onClick={() => plate.removeItem(entry.id)}
                          >
                            <Text>×</Text>
                          </View>
                        </View>
                      </View>

                      <View className='ns-pitem__controls'>
                        <ScrollView scrollX className='ns-pitem__portions'>
                          <View className='ns-pitem__portion-row'>
                            {food.portions.slice(0, 3).map((p, pIdx) => {
                              const active = entry.portionIndex === pIdx;
                              return (
                                <Text
                                  key={`${p.label_zh}_${pIdx}`}
                                  className={`ns-chip-sm ${active ? 'ns-chip-sm--active' : ''}`}
                                  onClick={() =>
                                    plate.updateItem(entry.id, { portionIndex: pIdx })
                                  }
                                >
                                  {`${p.label_zh} ${p.grams}g`}
                                </Text>
                              );
                            })}
                            <Text
                              className={`ns-chip-sm ${entry.portionIndex === undefined && entry.grams === 100 ? 'ns-chip-sm--active' : ''}`}
                              onClick={() =>
                                plate.updateItem(entry.id, {
                                  portionIndex: undefined,
                                  grams: 100,
                                })
                              }
                            >
                              100g
                            </Text>
                          </View>
                        </ScrollView>

                        <View className='ns-pitem__mult-row'>
                          <Text className='ns-pitem__grams num-tabular'>
                            {`合计 ${item.portion_used.grams}g`}
                          </Text>
                          <View className='ns-pitem__mults'>
                            {MULTIPLIERS.map((m) => (
                              <Text
                                key={m}
                                className={`ns-mult-btn num-tabular ${entry.count === m ? 'ns-mult-btn--active' : ''}`}
                                onClick={() => plate.updateItem(entry.id, { count: m })}
                              >
                                {`×${m}`}
                              </Text>
                            ))}
                            <Input
                              type='digit'
                              className='ns-grams-input num-tabular'
                              placeholder='克'
                              value={entry.portionIndex === undefined ? String(entry.grams ?? '') : ''}
                              onInput={(e) => {
                                const val = Number(e.detail.value);
                                if (Number.isFinite(val) && val > 0 && val <= 5000) {
                                  plate.updateItem(entry.id, {
                                    portionIndex: undefined,
                                    grams: val,
                                    count: 1,
                                  });
                                }
                              }}
                            />
                          </View>
                        </View>
                      </View>
                    </View>
                  );
                })}
              </View>

              {/* Meal Total Summary */}
              <View className='ns-card ns-drawer-summary'>
                <View className='ns-drawer-summary__head'>
                  <View>
                    <Text className='ns-drawer-hero num-tabular'>
                      {estimate.total_kcal !== null ? Math.round(estimate.total_kcal) : '—'}
                    </Text>
                    <Text className='ns-drawer-hero-unit'> kcal</Text>
                  </View>
                  <Text className='ns-drawer-meta num-tabular'>
                    {`总重 ${estimate.total_grams}g · ${estimate.item_count} 项食材`}
                  </Text>
                </View>

                <View className='ns-macro-bar'>
                  <View
                    className='ns-macro-bar__seg ns-macro-bar__seg--protein'
                    style={{ width: `${estimate.macro_energy_pct.protein}%` }}
                  />
                  <View
                    className='ns-macro-bar__seg ns-macro-bar__seg--carbs'
                    style={{ width: `${estimate.macro_energy_pct.carbs}%` }}
                  />
                  <View
                    className='ns-macro-bar__seg ns-macro-bar__seg--fat'
                    style={{ width: `${estimate.macro_energy_pct.fat}%` }}
                  />
                </View>

                <View className='ns-drawer-kpi'>
                  <View className='ns-drawer-kpi__cell'>
                    <Text className='ns-drawer-kpi__label'>蛋白质</Text>
                    <Text className='ns-drawer-kpi__val num-tabular'>
                      {`${formatNum(estimate.total_macros.protein_g)} g`}
                    </Text>
                    <Text className='ns-drawer-kpi__pct num-tabular'>
                      {`供能 ${estimate.macro_energy_pct.protein}%`}
                    </Text>
                  </View>
                  <View className='ns-drawer-kpi__cell'>
                    <Text className='ns-drawer-kpi__label'>净碳水</Text>
                    <Text className='ns-drawer-kpi__val num-tabular'>
                      {`${formatNum(estimate.total_macros.net_carbs_g)} g`}
                    </Text>
                    <Text className='ns-drawer-kpi__pct num-tabular'>
                      {`纤维 ${formatNum(estimate.total_macros.fiber_g)} g`}
                    </Text>
                  </View>
                  <View className='ns-drawer-kpi__cell'>
                    <Text className='ns-drawer-kpi__label'>总脂肪</Text>
                    <Text className='ns-drawer-kpi__val num-tabular'>
                      {`${formatNum(estimate.total_macros.fat_g)} g`}
                    </Text>
                    <Text className='ns-drawer-kpi__pct num-tabular'>
                      {`供能 ${estimate.macro_energy_pct.fat}%`}
                    </Text>
                  </View>
                </View>
              </View>

              {/* Cautions / Partial Data Honesty Note */}
              {estimate.unmeasured_summary.nutrients_with_gaps_count > 0 && (
                <View className='ns-drawer-note'>
                  <Text className='ns-drawer-note__text'>
                    {`† 数据诚实注记：${estimate.unmeasured_summary.note_zh}`}
                  </Text>
                </View>
              )}

              {estimate.cautions
                .filter((c) => !c.includes('unmeasured_summary'))
                .map((caution) => (
                  <View key={caution} className='ns-drawer-note'>
                    <Text className='ns-drawer-note__text'>{caution}</Text>
                  </View>
                ))}

              {/* Micronutrients Coverage */}
              <View className='ns-card ns-drawer-micros'>
                <View className='ns-drawer-micros__head'>
                  <Text className='ns-drawer-micros__title'>
                    本餐微量营养素 (% DRIs 2023)
                  </Text>
                  <Text
                    className='ns-drawer-toggle'
                    onClick={() => setShowAllNutrients((v) => !v)}
                  >
                    {showAllNutrients ? '精简高亮' : '展开全部 37 项'}
                  </Text>
                </View>

                {!showAllNutrients ? (
                  <View>
                    {microHighlightList.slice(0, 10).map((d) => (
                      <NutrientBarRow key={d.key} detail={d} showPartialMark />
                    ))}
                  </View>
                ) : (
                  <View>
                    {grouped.map((g) => (
                      <View key={g.key} className='ns-drawer-group'>
                        <Text className='ns-drawer-group__title'>
                          {`${g.title} (${g.items.length})`}
                        </Text>
                        {g.items.map((d) => (
                          <NutrientBarRow key={d.key} detail={d} showPartialMark />
                        ))}
                      </View>
                    ))}
                  </View>
                )}

                <Text className='ns-drawer-ref-note'>{REF_TYPE_DESC_ZH}</Text>
              </View>
            </ScrollView>
          </View>
        </View>
      )}
    </>
  );
}
