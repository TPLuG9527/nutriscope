import { Button, Input, ScrollView, Text, View } from '@tarojs/components';
import Taro, { useShareAppMessage, useShareTimeline } from '@tarojs/taro';
import type { FoodCategory, FoodItem, FoodOrigin, FoodState, RankingPresetId } from '@wholefood/core';
import { useCallback, useMemo, useState } from 'react';
import { BrandMark } from '../../components/BrandMark';
import { FoodCard } from '../../components/FoodCard';
import { MealPlateShell } from '../../components/MealPlateShell';
import { BRAND, getEngine } from '../../services/engine';
import { setPendingRankingTarget } from '../../store/navIntent';
import { usePlateStore } from '../../store/plateStore';
import { buildQueryString, CATEGORY_LABELS_ZH, MEDICAL_DISCLAIMER_ZH, POPULAR_FOOD_IDS } from '../../utils/format';
import './index.scss';

const ORIGIN_OPTIONS: Array<{ value: FoodOrigin | 'all'; label: string }> = [
  { value: 'all', label: '全部' }, { value: 'plant', label: '植物' }, { value: 'animal', label: '动物' }, { value: 'fungi', label: '菌藻' },
];
const STATE_OPTIONS: Array<{ value: FoodState | 'all'; label: string }> = [
  { value: 'all', label: '全部' }, { value: 'raw', label: '生' }, { value: 'cooked', label: '熟' }, { value: 'dried', label: '干' },
];
const QUICK_CATEGORIES: Array<FoodCategory | 'all'> = [
  'all', 'vegetables', 'fruits', 'poultry', 'meat', 'seafood', 'eggs_dairy', 'legumes', 'grains', 'tubers', 'nuts_seeds', 'fungi_algae', 'natural_powders', 'oils_fats',
];
const AUDIENCE_QUICK_CHIPS: Array<{ id: RankingPresetId; label: string }> = [
  { id: 'high_protein_lean', label: '高蛋白低脂' }, { id: 'low_sodium_high_potassium', label: '低钠高钾' }, { id: 'high_magnesium', label: '高镁恢复' },
  { id: 'high_fiber', label: '高膳食纤维' }, { id: 'high_omega3', label: '富含Omega-3' }, { id: 'high_iron', label: '高铁补血' },
  { id: 'high_calcium', label: '高钙原型' }, { id: 'high_folate', label: '高叶酸' }, { id: 'high_vit_c', label: '富含维C' },
];
const DISH_SUGGESTIONS = ['鸡胸肉', '西兰花', '西红柿', '牛油果', '黑豆', '三文鱼'];

export default function IndexPage() {
  const engine = useMemo(() => getEngine(), []);
  const stats = useMemo(() => engine.getStats(), [engine]);
  const plate = usePlateStore();
  const [query, setQuery] = useState('');
  const [origin, setOrigin] = useState<FoodOrigin | 'all'>('all');
  const [foodState, setFoodState] = useState<FoodState | 'all'>('all');
  const [category, setCategory] = useState<FoodCategory | 'all'>('all');
  const [activePreset, setActivePreset] = useState<RankingPresetId | null>(null);
  const [displayLimit, setDisplayLimit] = useState(30);
  const isWeapp = process.env.TARO_ENV === 'weapp';
  const [showFavTip, setShowFavTip] = useState(() => {
    if (!isWeapp) return false;
    try { return !Taro.getStorageSync('ns_fav_tip_seen'); } catch { return true; }
  });
  const dismissFavTip = useCallback(() => {
    setShowFavTip(false);
    try { Taro.setStorageSync('ns_fav_tip_seen', '1'); } catch { /* ignore */ }
  }, []);

  useShareAppMessage(() => ({
    title: `透食镜 · 免费查 ${stats.total_foods} 种天然食物全量 37 项营养素`,
    path: '/pages/index/index',
  }));
  useShareTimeline(() => ({
    title: `透食镜 · ${stats.total_foods} 种天然原型食物 37 项微量元素免费查`,
  }));

  const results = useMemo(() => {
    const trimmed = query.trim();
    const o = origin === 'all' ? undefined : origin;
    const s = foodState === 'all' ? undefined : foodState;
    const c = category === 'all' ? undefined : category;
    if (activePreset && !trimmed) {
      const ranked = engine.rankFoodsByNutrient(activePreset, { origin: o, state: s, category: c, limit: displayLimit });
      return { foods: ranked.results.map((h) => h.food), total: ranked.total_matched, presetLabel: ranked.criterion_name_zh };
    }
    if (!trimmed && !o && !s && !c) {
      const featured = POPULAR_FOOD_IDS.map((id) => engine.resolveFood(id)?.idx.food).filter((f): f is FoodItem => Boolean(f));
      const seen = new Set(featured.map((f) => f.id));
      const rest = engine.searchFoods('', { limit: displayLimit }).results.map((r) => r.food).filter((f) => !seen.has(f.id));
      return { foods: [...featured, ...rest].slice(0, displayLimit), total: stats.total_foods, presetLabel: null };
    }
    const res = engine.searchFoods(trimmed, { origin: o, state: s, category: c, limit: displayLimit });
    return { foods: res.results.map((h) => h.food), total: res.total, presetLabel: null };
  }, [engine, query, origin, foodState, category, activePreset, displayLimit, stats.total_foods]);

  const handleOpenFood = useCallback((food: FoodItem) => {
    Taro.navigateTo({ url: `/pages/food-detail/index${buildQueryString({ id: food.id })}` });
  }, []);
  const handleAddFood = useCallback((food: FoodItem) => {
    plate.addFood(food, { portionIndex: food.portions.length > 0 ? 0 : undefined, count: 1 });
    Taro.showToast({ title: '已加入餐盘', icon: 'none', duration: 850 });
  }, [plate.addFood]);
  const handleJumpRanking = useCallback((presetId: RankingPresetId) => {
    setPendingRankingTarget({ presetId });
    Taro.switchTab({ url: '/pages/ranking/index' });
  }, []);

  const metaText = results.presetLabel
    ? `${results.presetLabel} · 共 ${results.total} 种原型食物`
    : query.trim() ? `“${query.trim()}” 匹配 ${results.total} 项` : `常用天然原型食物 · 库内共 ${results.total} 项`;

  return (
    <View className='ns-page'>
      <View className='ns-container'>
        <View className='ns-home-head'>
          <View className='ns-home-brand'>
            <BrandMark size='md' />
            <View>
              <Text className='ns-masthead-coord'>NUTRISCOPE // 01 · WHOLE-FOOD INDEX</Text>
              <View className='ns-home-brand__line'>
                <Text className='ns-home-title'>{BRAND.name_zh}</Text>
                <Text className='ns-home-en font-mono'>{BRAND.name_en}</Text>
              </View>
            </View>
          </View>
          <View className='ns-topbar-right'>
            {isWeapp && <Button className='ns-share-pill' openType='share'>发给家人</Button>}
            <View className='ns-badge ns-badge--neutral ns-badge--mono ns-home-trust'><Text>{`公域库 · ${stats.total_foods}`}</Text></View>
          </View>
        </View>

        {showFavTip && (
          <View className='ns-fav-tip' onClick={dismissFavTip}>
            <Text className='ns-fav-tip__text'>点右上角「···」添加到我的小程序，以后微信下拉直接用</Text>
            <Text className='ns-fav-tip__close'>知道了</Text>
          </View>
        )}

        <View className='ns-console-panel'>
          <View className='ns-search-box'>
            <Text className='ns-search-icon'>⌕</Text>
            <Input className='ns-search-input' type='text' confirmType='search' value={query}
              placeholder='搜天然食材：鸡胸肉 / 抹茶 / jxr / salmon' placeholderClass='ns-search-placeholder'
              onInput={(e) => { setQuery(e.detail.value); if (e.detail.value.trim()) setActivePreset(null); setDisplayLimit(30); }} />
            {query.length > 0 && <View className='ns-search-clear' onClick={() => setQuery('')}><Text>×</Text></View>}
          </View>

          <View className='ns-section-label-row'>
            <Text className='ns-section-label'>人群与微量素直达</Text>
            <Text className='ns-section-link' onClick={() => Taro.switchTab({ url: '/pages/ranking/index' })}>完整榜单 →</Text>
          </View>
          <ScrollView scrollX className='ns-hscroll'>
            <View className='ns-hscroll__inner'>
              <View className={`ns-preset-pill ${activePreset === null ? 'ns-preset-pill--active' : ''}`}
                onClick={() => { setActivePreset(null); setDisplayLimit(30); }}>
                <Text className='ns-preset-pill__main'>全部原型</Text>
              </View>
              {AUDIENCE_QUICK_CHIPS.map((chip) => {
                const active = activePreset === chip.id;
                return (
                  <View key={chip.id} className={`ns-preset-pill ${active ? 'ns-preset-pill--active' : ''}`}
                    onClick={() => { setQuery(''); setActivePreset(active ? null : chip.id); setDisplayLimit(30); }}>
                    <Text className='ns-preset-pill__main'>{chip.label}</Text>
                  </View>
                );
              })}
            </View>
          </ScrollView>

          <View className='ns-console-divider' />
          <View className='ns-filter-bar'>
            <View className='ns-segment ns-origin-seg'>
              {ORIGIN_OPTIONS.map((opt) => (
                <Text key={opt.value} className={`ns-segment__item ${origin === opt.value ? 'ns-segment__item--active' : ''}`}
                  onClick={() => setOrigin(opt.value)}>{opt.label}</Text>
              ))}
            </View>
            <View className='ns-state-pills'>
              {STATE_OPTIONS.map((opt) => (
                <Text key={opt.value} className={`ns-state-chip ${foodState === opt.value ? 'ns-state-chip--active' : ''}`}
                  onClick={() => setFoodState(opt.value)}>{opt.label}</Text>
              ))}
            </View>
          </View>

          <ScrollView scrollX className='ns-hscroll ns-cat-scroll'>
            <View className='ns-hscroll__inner'>
              {QUICK_CATEGORIES.map((cat) => (
                <Text key={cat} className={`ns-cat-item ${category === cat ? 'ns-cat-item--active' : ''}`}
                  onClick={() => { setCategory(cat); setDisplayLimit(30); }}>
                  {cat === 'all' ? '全部分类' : CATEGORY_LABELS_ZH[cat]}
                </Text>
              ))}
            </View>
          </ScrollView>
        </View>

        <View className='ns-list-meta'>
          <Text className='ns-list-meta__text num-tabular'>{metaText}</Text>
          {activePreset && <Text className='ns-section-link' onClick={() => handleJumpRanking(activePreset)}>按此条件看详细排行 →</Text>}
        </View>

        {results.foods.length > 0 ? (
          <View className='ns-food-list ns-grid-desktop-2'>
            {results.foods.map((food) => (
              <FoodCard key={food.id} food={food} inPlate={plate.idSet.has(food.id)} onOpen={handleOpenFood} onAdd={handleAddFood} />
            ))}
          </View>
        ) : (
          <View className='ns-card ns-empty-card'>
            <Text className='ns-empty-title'>未找到直接匹配的原型食材</Text>
            <Text className='ns-empty-body'>为确保 37 项微量营养素真实可溯源，本库仅收录未经复杂调味的天然单食材（不收录复合菜品、奶茶或加工零食）。您可以将菜品拆解为单食材，点 + 加入底部餐盘合并估算：</Text>
            <View className='ns-empty-chips'>
              {DISH_SUGGESTIONS.map((name) => (
                <Text key={name} className='ns-badge ns-badge--accent ns-empty-chip'
                  onClick={() => { setQuery(name); setOrigin('all'); setFoodState('all'); setCategory('all'); setActivePreset(null); }}>
                  {name}
                </Text>
              ))}
            </View>
          </View>
        )}

        {results.foods.length < results.total && (
          <View className='ns-load-more' onClick={() => setDisplayLimit((n) => n + 30)}>
            <Text className='num-tabular'>{`显示更多 (${results.foods.length} / ${results.total})`}</Text>
          </View>
        )}

        <View className='ns-home-footer'>
          <Text className='ns-home-footer__text'>{MEDICAL_DISCLAIMER_ZH}</Text>
          <Text className='ns-home-footer__meta font-mono'>{`100% Free & Open Source · Zero VIP Paywall · ${BRAND.data_license} Data`}</Text>
        </View>
      </View>
      <MealPlateShell isTabPage />
    </View>
  );
}
