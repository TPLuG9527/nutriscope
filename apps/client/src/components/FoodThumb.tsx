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
  const [loadedUrl, setLoadedUrl] = useState<string | null>(null);
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const photoUrl = resolveFoodPhotoUrl(food);
  const wantReal = Boolean(photoUrl && failedUrl !== photoUrl);
  const isLoaded = Boolean(wantReal && loadedUrl === photoUrl);
  const fallbackSrc = resolveFoodVisualFallback(food);
  const mod = isLoaded ? 'real' : 'fallback';
  return (
    <View className={`ns-food-thumb ns-food-thumb--${size} ns-food-thumb--${mod}`}>
      {!isLoaded && (
        <Image
          className='ns-food-thumb__img ns-food-thumb__img--fallback'
          src={fallbackSrc}
          mode='aspectFit'
          lazyLoad
        />
      )}
      {wantReal && (
        <Image
          className={`ns-food-thumb__img ns-food-thumb__img--real ${isLoaded ? 'ns-food-thumb__img--loaded' : 'ns-food-thumb__img--loading'}`}
          src={photoUrl as string}
          mode='aspectFill'
          lazyLoad
          onLoad={() => { if (photoUrl) setLoadedUrl(photoUrl); }}
          onError={() => { if (photoUrl) setFailedUrl(photoUrl); }}
        />
      )}
    </View>
  );
});
