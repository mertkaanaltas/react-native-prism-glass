import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View, type ColorValue, type PressableProps } from 'react-native';
import Animated, { interpolateColor, useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { GlassSurface } from './GlassSurface';
import type { GlassMaterial } from './material';
import { pressSpring, useGlassPress } from './motion';

export interface GlassSwitchProps extends Pick<PressableProps,
  'accessibilityLabel' | 'accessibilityHint' | 'testID' | 'disabled' | 'style'> {
  value?: boolean;
  defaultValue?: boolean;
  onValueChange?: (value: boolean) => void;
  material?: GlassMaterial;
  activeColor?: string;
  thumbColor?: ColorValue;
}

export function GlassSwitch({
  value, defaultValue = false, onValueChange, material, activeColor = 'rgba(68,220,238,0.61)',
  thumbColor = '#f5faff', disabled, style, ...props
}: GlassSwitchProps): React.JSX.Element {
  const [internal, setInternal] = useState(defaultValue);
  const checked = value ?? internal;
  const progress = useSharedValue(checked ? 1 : 0);
  const glass = useGlassPress();

  useEffect(() => {
    progress.set(withSpring(checked ? 1 : 0, pressSpring));
  }, [checked, progress]);

  const thumb = useAnimatedStyle(() => ({
    transform: [{ translateX: 28 * progress.get() }],
  }));
  const track = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(Math.min(1, Math.max(0, progress.get())), [0, 1],
      ['rgba(68,220,238,0)', activeColor]),
  }));
  return (
    <GlassSurface radius={24} material={material} motion={glass.motion}
      style={[styles.shell, disabled && styles.disabled]}>
      <Pressable {...props} disabled={disabled} accessibilityRole="switch"
        accessibilityState={{ checked, disabled: disabled ?? false }}
        onPressIn={glass.onPressIn} onPressOut={glass.onPressOut}
        onPress={() => {
          if (value === undefined) setInternal(!checked);
          onValueChange?.(!checked);
        }}
        style={(state) => [styles.touch, state.pressed && styles.pressed, typeof style === 'function' ? style(state) : style]}>
        <View pointerEvents="none" style={styles.track}>
          <Animated.View style={[StyleSheet.absoluteFill, styles.track, track]} />
          <Animated.View style={[styles.thumb, { backgroundColor: thumbColor }, thumb]} />
        </View>
      </Pressable>
    </GlassSurface>
  );
}

const styles = StyleSheet.create({
  shell: { alignSelf: 'flex-start' },
  touch: { minWidth: 66, minHeight: 48, alignItems: 'center', justifyContent: 'center' },
  track: { width: 61, height: 39, borderRadius: 22, justifyContent: 'center' },
  thumb: { width: 25, height: 25, borderRadius: 13, marginLeft: 4 },
  pressed: { opacity: 0.84 },
  disabled: { opacity: 0.48 },
});
