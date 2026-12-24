import { Text, View } from '@tarojs/components';
import type { NutrientDetail } from '@wholefood/core';
import { memo } from 'react';
import { formatNutrientValue, getBarVariant, REF_TYPE_LABELS } from '../utils/format';
import './NutrientBarRow.scss';

interface NutrientBarRowProps {
  detail: NutrientDetail;
  onSelect?: (detail: NutrientDetail) => void;
  showPartialMark?: boolean;
}

/** 4-column Swiss tabular nutrient row strictly preserving null ('—'/'未测') vs 0 ('0.0'). */
export const NutrientBarRow = memo(function NutrientBarRow({ detail, onSelect, showPartialMark = false }: NutrientBarRowProps) {
  const isNull = detail.value === null || detail.value === undefined;
  const variant = getBarVariant(detail);
  const clamped = detail.dri_pct !== null && detail.dri_pct !== undefined ? Math.max(0, Math.min(100, detail.dri_pct)) : 0;
  const isRich = !isNull && detail.direction === 'higher_better' && (detail.dri_pct ?? 0) >= 25;
  const dagger = showPartialMark && Boolean(detail.is_partial) && !isNull;
  const pctCls = detail.exceeds_ul ? 'ns-nrow__pct--ul' : detail.direction === 'limit' ? 'ns-nrow__pct--limit' : isRich ? 'ns-nrow__pct--rich' : '';

  return (
    <View className={`ns-nrow ${isNull ? 'ns-nrow--unmeasured' : ''} ${onSelect ? 'ns-nrow--clickable' : ''}`} onClick={() => onSelect?.(detail)}>
      <View className='ns-nrow__label-col'>
        <View className='ns-nrow__name-line'>
          <Text className='ns-nrow__name'>{detail.name_zh}</Text>
          {dagger && <Text className='ns-nrow__dagger'>†</Text>}
        </View>
        <View className='ns-nrow__meta'>
          <Text className='ns-nrow__reftype font-mono'>{REF_TYPE_LABELS[detail.ref_type] ?? detail.ref_type}</Text>
          {detail.exceeds_ul && <Text className='ns-nrow__ul-flag'>超UL</Text>}
        </View>
      </View>
      <View className='ns-nrow__bar-col'>
        {isNull ? <View className='ns-bar-track ns-bar-track--unmeasured' />
          : <View className='ns-bar-track'><View className={`ns-bar-fill ns-bar-fill--${variant}`} style={{ width: `${clamped}%` }} /></View>}
      </View>
      <View className='ns-nrow__val-col'>
        <Text className={`ns-nrow__val num-tabular ${isNull ? 'ns-nrow__val--muted' : ''}`}>
          {isNull ? '—' : formatNutrientValue(detail.value, detail.unit)}
        </Text>
      </View>
      <View className='ns-nrow__pct-col'>
        {isNull ? <Text className='ns-nrow__unmeasured-tag'>未测</Text>
          : <Text className={`ns-nrow__pct num-tabular ${pctCls}`}>{detail.dri_pct !== null ? `${detail.dri_pct.toFixed(1)}%` : '—'}{dagger ? '†' : ''}</Text>}
      </View>
    </View>
  );
});
