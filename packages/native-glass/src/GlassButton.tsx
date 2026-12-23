import React from 'react';
import { Pressable, StyleSheet, Text, View, type ColorValue, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';
import { GlassSurface } from './GlassSurface';
import type { GlassMaterial } from './material';
import { useGlassPress } from './motion';

export interface GlassButtonProps extends Omit<PressableProps, 'accessibilityRole' | 'children'> {
  children: React.ReactNode;
  material?: GlassMaterial;
  radius?: number;
  foregroundColor?: ColorValue;
  fallbackColor?: ColorValue;
  containerStyle?: StyleProp<ViewStyle>;
}

export function GlassButton({
  children, material, radius = 23, foregroundColor = '#f5f9ff', fallbackColor, containerStyle,
  style, disabled, onPressIn, onPressOut, ...props
}: GlassButtonProps): React.JSX.Element {
  const glass = useGlassPress();
  return (
    <GlassSurface material={material} radius={radius} motion={glass.motion} fallbackColor={fallbackColor}
      style={[containerStyle, disabled && styles.disabled]}>
      <Pressable {...props} disabled={disabled} accessibilityRole="button"
        onPressIn={(event) => { glass.onPressIn(event); onPressIn?.(event); }}
        onPressOut={(event) => { glass.onPressOut(); onPressOut?.(event); }}
        style={(state) => [styles.button, state.pressed && styles.pressed, typeof style === 'function' ? style(state) : style]}>
        <View pointerEvents="none" style={styles.inner}>
          {typeof children === 'string' || typeof children === 'number'
            ? <Text style={[styles.label, { color: foregroundColor }]}>{children}</Text> : children}
        </View>
      </Pressable>
    </GlassSurface>
  );
}

const styles = StyleSheet.create({
  button: { minHeight: 48, paddingHorizontal: 17, paddingVertical: 10, alignItems: 'center', justifyContent: 'center' },
  inner: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
  label: { fontSize: 15, fontWeight: '600', textAlign: 'center' },
  pressed: { opacity: 0.79 },
  disabled: { opacity: 0.48 },
});
