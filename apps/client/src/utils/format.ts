import type { EvidenceCertainty, FoodCategory, FoodOrigin, FoodState, NutrientDetail, NutrientGroup, TargetAudience } from '@wholefood/core';

export const getCertaintyBadgeClass = (c?: EvidenceCertainty): string =>
  c === 'high' ? 'ns-badge--accent' : c === 'evolving' ? 'ns-badge--caution' : 'ns-badge--evidence';

export const CATEGORY_LABELS_ZH: Record<FoodCategory, string> = {
  vegetables: '蔬菜',
  fruits: '水果',
  grains: '谷物',
  legumes: '豆类',
  tubers: '薯类',
  meat: '红肉',
  poultry: '禽肉',
  seafood: '水产',
  eggs_dairy: '蛋奶',
  nuts_seeds: '坚果籽',
  oils_fats: '天然油',
  fungi_algae: '菌藻',
  herbs_spices: '香辛料',
  natural_powders: '粉饮茶',
};

export const ORIGIN_LABELS_ZH: Record<FoodOrigin, string> = {
  plant: '植物性',
  animal: '动物性',
  fungi: '菌藻类',
  mixed: '混合',
};

export const STATE_LABELS_ZH: Record<FoodState, string> = {
  raw: '生',
  cooked: '熟',
  dried: '干',
};

export const STATE_LONG_LABELS_ZH: Record<FoodState, string> = {
  raw: '生鲜 Raw',
  cooked: '熟制 Cooked',
  dried: '干制 Dried',
};

export const AUDIENCE_LABELS_ZH: Record<TargetAudience, string> = {
  fitness: '增肌减脂',
  chronic_risk: '控糖控压',
  longevity_pa: '抗炎长寿',
  pregnancy_family: '孕产家庭',
  plant_lowcarb: '素食低碳',
};

export const NUTRIENT_GROUP_META: Array<{
  key: NutrientGroup;
  title: string;
  subtitle: string;
}> = [
  { key: 'macro', title: '宏量与能量基础', subtitle: '热量 · 蛋白 · 净碳水 · 纤维' },
  { key: 'fatty_acid', title: '脂肪酸与甾醇', subtitle: '饱和/不饱和 · Omega-3/6 · 胆固醇' },
  { key: 'vitamin', title: '维生素全谱', subtitle: '脂溶与水溶性维生素 · 12项' },
  { key: 'mineral', title: '矿物质全谱', subtitle: '常量与微量元素 · 10项' },
  { key: 'other', title: '其他指标', subtitle: '水分' },
];

export const REF_TYPE_LABELS: Record<string, string> = {
  RNI: 'RNI',
  AI: 'AI',
  PI_NCD: 'PI-NCD',
  AMDR: 'AMDR',
  CAP: 'CAP',
};

export const REF_TYPE_DESC_ZH =
  'RNI=推荐摄入量 · AI=适宜摄入量 · PI-NCD=预防慢病参考值 · CAP=建议上限 · UL=可耐受最高摄入量';

/**
 * Format a numeric nutrient value strictly preserving null vs 0 distinction.
 */
export function formatNutrientValue(val: number | null | undefined, unit: string): string {
  if (val === null || val === undefined || Number.isNaN(val)) {
    return '—';
  }
  const abs = Math.abs(val);
  let text: string;
  if (unit === 'kcal' || unit === 'kJ') {
    text = String(Math.round(val));
  } else if (val === 0) {
    text = '0.0';
  } else if (abs >= 100) {
    text = String(Math.round(val));
  } else if (abs >= 1) {
    text = val.toFixed(1);
  } else if (abs >= 0.01) {
    text = val.toFixed(2);
  } else {
    text = val.toFixed(3);
  }
  return `${text} ${unit}`;
}

export function formatNum(val: number | null | undefined, digits = 1): string {
  if (val === null || val === undefined || Number.isNaN(val)) return '—';
  return Number(val.toFixed(digits)).toString();
}

export function getBarVariant(detail: NutrientDetail): 'low' | 'source' | 'rich' | 'limit' | 'ul' {
  if (detail.exceeds_ul) return 'ul';
  if (detail.direction === 'limit') return 'limit';
  const pct = detail.dri_pct ?? 0;
  if (pct >= 25) return 'rich';
  if (pct >= 10) return 'source';
  return 'low';
}

export function groupNutrients(details: NutrientDetail[]) {
  return NUTRIENT_GROUP_META.map((meta) => ({
    ...meta,
    items: details.filter((d) => d.group === meta.key),
  })).filter((g) => g.items.length > 0);
}

/** Quick navigation helper matching cross-page links */
export function buildQueryString(params: Record<string, string | number | undefined>): string {
  const parts: string[] = [];
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== '') {
      parts.push(`${encodeURIComponent(k)}=${encodeURIComponent(String(v))}`);
    }
  }
  return parts.length > 0 ? `?${parts.join('&')}` : '';
}

export const POPULAR_FOOD_IDS = [
  'chicken-breast-cooked',
  'salmon-atlantic-farmed-cooked',
  'broccoli-cooked',
  'spinach-baby-raw',
  'avocado-raw',
  'pumpkin-seeds-raw',
  'oyster-eastern-cooked',
  'black-bean-cooked',
  'tomato-raw',
  'beef-eye-of-round-raw',
];

export function formatFoodSourceBadge(source: string, fdcId?: number): string {
  if (source === 'mext_2020') {
    return '日本文部科学省八订 (MEXT) · CC-BY-4.0';
  }
  if (source === 'cn_fct_public') {
    return '中国食物成分表公开数据';
  }
  return fdcId ? `USDA #${fdcId} · CC0` : 'USDA FDC · CC0';
}

export const MEDICAL_DISCLAIMER_ZH =
  '本工具营养数值源自 USDA FoodData Central（CC0-1.0 公共领域）及日本文部科学省《食品标准成分表（八订）》2023 增补版（CC-BY-4.0），参考值对标《中国居民膳食营养素参考摄入量（DRIs 2023）》。内容仅供健康科普与日常饮食估算，不构成医疗诊断或处方；慢性病患者、孕产妇及特殊人群请遵从临床医生或注册营养师指导。';
