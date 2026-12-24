import { View } from '@tarojs/components';
import { memo } from 'react';
import './BrandMark.scss';

/** Swiss Precision Optical Reticle (data transparency motif, NOT a camera shutter). */
export const BrandMark = memo(function BrandMark({ size = 'md' }: { size?: 'sm' | 'md' }) {
  return (
    <View className={`ns-reticle ns-reticle--${size}`}>
      <View className='ns-reticle__axis-h' />
      <View className='ns-reticle__axis-v' />
      <View className='ns-reticle__ring' />
      <View className='ns-reticle__dot' />
    </View>
  );
});
