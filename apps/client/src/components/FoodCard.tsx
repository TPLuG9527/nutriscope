import { Text, View } from '@tarojs/components';
import type { FoodItem } from '@wholefood/core';
import {
  CATEGORY_LABELS_ZH,
  formatNum,
  ORIGIN_LABELS_ZH,
  STATE_LABELS_ZH,
} from '../utils/format';
import { FoodThumb } from './FoodThumb';
import './FoodCard.scss';

interface FoodCardProps {
  food: FoodItem;
  onOpen: (food: FoodItem) => void;
  onAdd: (food: FoodItem) => void;
  inPlate?: boolean;
}

export function FoodCard({ food, onOpen, onAdd, inPlate = false }: FoodCardProps) {
  const firstPortion = food.portions[0];
  const portionKcal =
    firstPortion && food.per_100g.kcal !== null
      ? Math.round((food.per_100g.kcal * firstPortion.grams) / 100)
      : null;

  const visibleTags = food.tags.slice(0, 3);
  const firstCaution = food.cautions[0];
  const macroPct = food.derived.macro_energy_pct;

  return (
    <View
      className='ns-card ns-fcard'
      hoverClass='ns-card--active'
      hoverStayTime={80}
      onClick={() => onOpen(food)}
    >
      <View className='ns-fcard__top'>
        <View className='ns-fcard__title-wrap'>
          <View className='ns-fcard__title-row'>
            <Text className='ns-fcard__name'>{food.name_zh}</Text>
            <Text className='ns-badge ns-badge--neutral ns-fcard__state'>
              {STATE_LABELS_ZH[food.state]}
            </Text>
          </View>
          <Text className='ns-fcard__sub'>
            {ORIGIN_LABELS_ZH[food.origin]} · {CATEGORY_LABELS_ZH[food.category]}
            {firstPortion
              ? ` · ${firstPortion.label_zh} ≈ ${firstPortion.grams}g${portionKcal !== null ? ` (${portionKcal} kcal)` : ''}`
              : ''}
          </Text>
          {(visibleTags.length > 0 || firstCaution) && (
            <View className='ns-fcard__tags'>
              {visibleTags.map((tag) => (
                <Text key={tag} className='ns-badge ns-badge--accent ns-fcard__tag'>
                  {tag}
                </Text>
              ))}
              {firstCaution && visibleTags.length < 3 && (
                <Text className='ns-badge ns-badge--caution ns-fcard__tag'>
                  {firstCaution}
                </Text>
              )}
            </View>
          )}
        </View>

        <View className='ns-fcard__visual-col'>
          <FoodThumb food={food} size='md' />
          <View className='ns-fcard__kcal-col'>
            <Text className='ns-fcard__kcal num-tabular'>
              {food.per_100g.kcal !== null ? Math.round(food.per_100g.kcal) : '—'}
            </Text>
            <Text className='ns-fcard__unit'>kcal/100g</Text>
          </View>
        </View>
      </View>

      {/* Inline 3px (6rpx) macro-energy spectrum bar */}
      <View className='ns-card-spectrum'>
        {macroPct.protein > 0 && (
          <View
            className='ns-card-spectrum__seg ns-card-spectrum__seg--p'
            style={{ width: `${macroPct.protein}%` }}
          />
        )}
        {macroPct.carbs > 0 && (
          <View
            className='ns-card-spectrum__seg ns-card-spectrum__seg--c'
            style={{ width: `${macroPct.carbs}%` }}
          />
        )}
        {macroPct.fat > 0 && (
          <View
            className='ns-card-spectrum__seg ns-card-spectrum__seg--f'
            style={{ width: `${macroPct.fat}%` }}
          />
        )}
      </View>

      <View className='ns-fcard__bottom'>
        <View className='ns-fcard__macros-row'>
          <View className='ns-macro-dot-item'>
            <View className='ns-mdot ns-mdot--p' />
            <Text className='ns-fcard__macro-txt num-tabular'>
              {`P ${formatNum(food.per_100g.protein_g)}g`}
            </Text>
          </View>
          <View className='ns-macro-dot-item'>
            <View className='ns-mdot ns-mdot--c' />
            <Text className='ns-fcard__macro-txt num-tabular'>
              {`净碳 ${formatNum(food.per_100g.net_carbs_g)}g`}
            </Text>
          </View>
          <View className='ns-macro-dot-item'>
            <View className='ns-mdot ns-mdot--f' />
            <Text className='ns-fcard__macro-txt num-tabular'>
              {`F ${formatNum(food.per_100g.fat_g)}g`}
            </Text>
          </View>
          {food.derived.protein_per_100kcal !== null &&
            food.derived.protein_per_100kcal >= 8 && (
              <Text className='ns-fcard__density num-tabular'>
                {`密度 ${formatNum(food.derived.protein_per_100kcal)}`}
              </Text>
            )}
        </View>
        <View
          className={`ns-add-btn ${inPlate ? 'ns-add-btn--added' : ''}`}
          onClick={(e) => {
            e.stopPropagation();
            onAdd(food);
          }}
        >
          <Text>{inPlate ? '✓' : '+'}</Text>
        </View>
      </View>
    </View>
  );
}
