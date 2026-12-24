import { Image, View } from '@tarojs/components';
import type { FoodItem } from '@wholefood/core';
import { memo, useState } from 'react';
import { resolveFoodPhotoUrl, resolveFoodVisualFallback } from '../utils/foodVisuals';
import './FoodThumb.scss';

interface FoodThumbProps {
  food: Pick<FoodItem, 'category' | 'name_zh' | 'name_en' | 'photo_key'>;
  size?: 'xs' | 'sm' | 'md' | 'lg';
}

export const FoodThumb = memo(function FoodThumb({ food, size = 'md' }: FoodThumbProps) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const photoUrl = resolveFoodPhotoUrl(food);
  const useReal = Boolean(photoUrl && failedUrl !== photoUrl);
  const src = useReal ? (photoUrl as string) : resolveFoodVisualFallback(food);
  const mod = useReal ? 'real' : 'fallback';
  return (
    <View className={`ns-food-thumb ns-food-thumb--${size} ns-food-thumb--${mod}`}>
      <Image
        className={`ns-food-thumb__img ns-food-thumb__img--${mod}`}
        src={src}
        mode={useReal ? 'aspectFill' : 'aspectFit'}
        lazyLoad
        onError={() => { if (photoUrl) setFailedUrl(photoUrl); }}
      />
    </View>
  );
});
