import { Image } from 'expo-image';
import { StyleSheet } from 'react-native';

import { ICON_CORNER } from '../lib/brand-icon';

export type BrandMarkProps = { size?: number };

const DEFAULT_SIZE = 24;

/** The Talino app icon, drawn small beside the name on a certificate (the same picture as the PDF's and the public page's header). */
export function BrandMark({ size = DEFAULT_SIZE }: BrandMarkProps) {
  return <Image source={require('@/assets/images/icon.png')} accessibilityElementsHidden style={[styles.mark, { width: size, height: size, borderRadius: size * ICON_CORNER }]} />;
}

const styles = StyleSheet.create({
  mark: {
    borderCurve: 'continuous',
  },
});
