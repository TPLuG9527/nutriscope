import { Text, View } from '@tarojs/components';
import type { NutrientDetail } from '@wholefood/core';
import { formatNutrientValue, getBarVariant, REF_TYPE_LABELS } from '../utils/format';
import './NutrientBarRow.scss';

interface NutrientBarRowProps {
  detail: NutrientDetail;
  onSelect?: (detail: NutrientDetail) => void;
  showPartialMark?: boolean;
}

/**
 * 4-column Swiss tabular nutrient row strictly preserving null vs 0 distinction.
 * - value === null => dashed empty track + '—' + '未测' badge (NEVER '0' or '0.0%').
 * - value === 0    => solid empty track + '0 unit' + '0.0%'.
 */
export function NutrientBarRow({
  detail,
  onSelect,
  showPartialMark = false,
}: NutrientBarRowProps) {
  const isUnmeasured = detail.value === null || detail.value === undefined;
  const barVariant = getBarVariant(detail);
  const clampedPct =
    detail.dri_pct !== null && detail.dri_pct !== undefined
      ? Math.max(0, Math.min(100, detail.dri_pct))
      : 0;
  const isRich = !isUnmeasured && detail.direction === 'higher_better' && (detail.dri_pct ?? 0) >= 25;
  const showDagger = showPartialMark && Boolean(detail.is_partial) && !isUnmeasured;

  return (
    <View
      className={`ns-nrow ${isUnmeasured ? 'ns-nrow--unmeasured' : ''} ${onSelect ? 'ns-nrow--clickable' : ''}`}
      onClick={() => onSelect?.(detail)}
    >
      <View className='ns-nrow__label-col'>
        <View className='ns-nrow__name-line'>
          <Text className='ns-nrow__name'>{detail.name_zh}</Text>
          {showDagger && <Text className='ns-nrow__dagger'>†</Text>}
        </View>
        <View className='ns-nrow__meta'>
          <Text className='ns-nrow__reftype font-mono'>
            {REF_TYPE_LABELS[detail.ref_type] ?? detail.ref_type}
          </Text>
          {detail.exceeds_ul && (
            <Text className='ns-nrow__ul-flag'>超UL</Text>
          )}
        </View>
      </View>

      <View className='ns-nrow__bar-col'>
        {isUnmeasured ? (
          <View className='ns-bar-track ns-bar-track--unmeasured' />
        ) : (
          <View className='ns-bar-track'>
            <View
              className={`ns-bar-fill ns-bar-fill--${barVariant}`}
              style={{ width: `${clampedPct}%` }}
            />
          </View>
        )}
      </View>

      <View className='ns-nrow__val-col'>
        <Text className={`ns-nrow__val num-tabular ${isUnmeasured ? 'ns-nrow__val--muted' : ''}`}>
          {isUnmeasured ? '—' : formatNutrientValue(detail.value, detail.unit)}
        </Text>
      </View>

      <View className='ns-nrow__pct-col'>
        {isUnmeasured ? (
          <Text className='ns-nrow__unmeasured-tag'>未测</Text>
        ) : (
          <Text
            className={`ns-nrow__pct num-tabular ${
              detail.exceeds_ul
                ? 'ns-nrow__pct--ul'
                : detail.direction === 'limit'
                  ? 'ns-nrow__pct--limit'
                  : isRich
                    ? 'ns-nrow__pct--rich'
                    : ''
            }`}
          >
            {detail.dri_pct !== null ? `${detail.dri_pct.toFixed(1)}%` : '—'}
            {showDagger ? '†' : ''}
          </Text>
        )}
      </View>
    </View>
  );
}
