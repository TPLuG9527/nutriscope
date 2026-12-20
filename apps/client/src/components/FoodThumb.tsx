import { Image, View } from '@tarojs/components';
import type { FoodItem } from '@wholefood/core';
import { getFoodThumbSrc } from '../utils/foodVisuals';
import './FoodThumb.scss';

interface FoodThumbProps {
  food: Pick<FoodItem, 'category' | 'name_zh' | 'name_en'>;
  size?: 'xs' | 'sm' | 'md' | 'lg';
}

export function FoodThumb({ food, size = 'md' }: FoodThumbProps) {
  const src = getFoodThumbSrc(food);
  return (
    <View className={`ns-food-thumb ns-food-thumb--${size}`}>
      <Image
        className='ns-food-thumb__img'
        src={src}
        mode='aspectFit'
        lazyLoad
      />
    </View>
  );
}
