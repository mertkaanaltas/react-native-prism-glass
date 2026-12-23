import { useCallback } from 'react';
import type { GestureResponderEvent } from 'react-native';
import { ReduceMotion, useDerivedValue, useReducedMotion, useSharedValue, withSpring } from 'react-native-reanimated';
import { scheduleOnUI } from 'react-native-worklets';
import { useGlassSceneControls } from './GlassScene';
import type { GlassTouch, GlassMotion } from './GlassSurface';

export const pressSpring: { stiffness: number; damping: number; mass: number; reduceMotion: ReduceMotion } = {
  stiffness: 320, damping: 17, mass: 0.63, reduceMotion: ReduceMotion.System,
};

export function useGlassPress(): {
  motion: GlassMotion;
  onPressIn: (event: GestureResponderEvent) => void;
  onPressOut: () => void;
} {
  const { trackLayoutFor } = useGlassSceneControls();
  const reduce = useReducedMotion();
  const position = useSharedValue({ x: 0, y: 0 });
  const pressure = useSharedValue(0);
  const touch = useDerivedValue<GlassTouch>(() => ({ ...position.get(), pressure: pressure.get() }));

  const start = useCallback((x: number, y: number): void => {
    'worklet';
    if (reduce) return;
    position.set({ x, y });
    pressure.set(withSpring(1, pressSpring));
    trackLayoutFor(640);
  }, [position, pressure, reduce, trackLayoutFor]);
  const release = useCallback((): void => {
    'worklet';
    if (reduce) return;
    pressure.set(withSpring(0, pressSpring));
    trackLayoutFor(640);
  }, [pressure, reduce, trackLayoutFor]);

  const onPressIn = useCallback((event: GestureResponderEvent): void => {
    const { locationX, locationY } = event.nativeEvent;
    scheduleOnUI(start, locationX, locationY);
  }, [start]);
  const onPressOut = useCallback((): void => scheduleOnUI(release), [release]);
  return { motion: { touch }, onPressIn, onPressOut };
}
