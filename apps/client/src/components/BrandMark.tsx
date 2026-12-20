import { View } from '@tarojs/components';
import './BrandMark.scss';

interface BrandMarkProps {
  size?: 'sm' | 'md';
}

/**
 * Swiss Precision Optical Reticle motif for 透食镜 · NutriScope.
 * Pure View primitives so it renders razor-sharp on both WeChat Mini Program and H5.
 * Symbolizes data transparency (optical measurement scale), NEVER a camera shutter.
 */
export function BrandMark({ size = 'md' }: BrandMarkProps) {
  return (
    <View className={`ns-reticle ns-reticle--${size}`}>
      <View className='ns-reticle__axis-h' />
      <View className='ns-reticle__axis-v' />
      <View className='ns-reticle__ring' />
      <View className='ns-reticle__dot' />
    </View>
  );
}
