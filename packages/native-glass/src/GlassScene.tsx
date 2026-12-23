import {
  Canvas, Fill, FilterMode, ImageShader, MipmapMode, type SkImage, type SkRuntimeEffect,
} from '@shopify/react-native-skia';
import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  AccessibilityInfo, AppState, PixelRatio, Platform, StyleSheet,
  type LayoutChangeEvent, type View, type ViewProps,
} from 'react-native';
import Animated, {
  measure, useAnimatedReaction, useAnimatedRef, useDerivedValue, useFrameCallback, useSharedValue,
  type SharedValue,
} from 'react-native-reanimated';
import { scheduleOnRN, scheduleOnUI } from 'react-native-worklets';
import { EMPTY_BOUNDS, sameBounds, type GlassBounds } from './geometry';
import { fixedTier, initialQuality, stepQuality, TIER_NAMES, type GlassQuality, type GlassQualityTier, type Tier } from './quality';
import { getGlassEffect } from './runtimeEffect';

export type BackdropFit = 'cover' | 'contain' | 'fill';
export type GlassBaseColor = readonly [red: number, green: number, blue: number];

export interface GlassSceneProps extends ViewProps {
  image?: SkImage | null;
  fit?: BackdropFit;
  baseColor?: GlassBaseColor;
  quality?: GlassQuality;
  targetFrameRate?: number;
  respectReduceTransparency?: boolean;
  onQualityChange?: (quality: GlassQualityTier | 'off') => void;
}

export interface GlassSceneControls {
  /** Call on the JS thread after moving an ancestor outside the provided components. */
  invalidateLayout: (durationMs?: number) => void;
  /** Call inside a worklet while an external animation or gesture is moving glass. */
  trackLayoutFor: (durationMs?: number) => void;
}

export const LINEAR_SAMPLING: { filter: FilterMode; mipmap: MipmapMode } = {
  filter: FilterMode.Linear,
  mipmap: MipmapMode.None,
};
const DEFAULT_BASE: GlassBaseColor = [0.025, 0.061, 0.125];
const idleControls: GlassSceneControls = { invalidateLayout: () => {}, trackLayoutFor: () => { 'worklet'; } };

interface SceneContextValue extends GlassSceneControls {
  image: SkImage | null;
  fit: BackdropFit;
  rect: GlassBounds;
  base: [number, number, number, number];
  effect: SkRuntimeEffect | null;
  frame: SharedValue<number>;
  viewport: SharedValue<GlassBounds>;
  tier: SharedValue<Tier>;
  adaptive: boolean;
  density: number;
}

const GlassSceneContext = createContext<SceneContextValue | null>(null);

export function useGlassScene(): SceneContextValue | null {
  return useContext(GlassSceneContext);
}

export function useGlassSceneControls(): GlassSceneControls {
  const scene = useGlassScene();
  return scene ?? idleControls;
}

function clampColor(value: number): number {
  return Number.isFinite(value) ? Math.max(0, Math.min(1, value)) : 0;
}

export function GlassScene({
  image = null, fit = 'cover', baseColor = DEFAULT_BASE, quality = 'auto', targetFrameRate = 60,
  respectReduceTransparency = true, onQualityChange, children, style, onLayout, ...viewProps
}: GlassSceneProps): React.JSX.Element {
  const root = useAnimatedRef<View>();
  const viewport = useSharedValue<GlassBounds>(EMPTY_BOUNDS);
  const remaining = useSharedValue(180);
  const frame = useSharedValue(0);
  const density = PixelRatio.get();
  const [rect, setRect] = useState<GlassBounds>(EMPTY_BOUNDS);
  const [foreground, setForeground] = useState(() => AppState.currentState !== 'background');
  const [reduceTransparency, setReduceTransparency] = useState(false);
  const hz = Number.isFinite(targetFrameRate) ? Math.max(30, Math.min(144, targetFrameRate)) : 60;
  const targetMs = 1000 / hz;
  const adaptive = quality === 'auto';
  const stats = useSharedValue(initialQuality(targetMs));
  const tier = useDerivedValue(() => adaptive ? stats.get().tier : fixedTier(quality));
  const effect = image && quality !== 'off' && !(respectReduceTransparency && reduceTransparency)
    ? getGlassEffect() : null;
  const frameEnabled = Boolean(effect) && foreground;

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => setForeground(state === 'active'));
    return () => subscription.remove();
  }, []);

  useEffect(() => {
    if (!respectReduceTransparency || Platform.OS !== 'ios') return;
    let live = true;
    AccessibilityInfo.isReduceTransparencyEnabled().then((enabled) => {
      if (live) setReduceTransparency(enabled);
    }).catch(() => {});
    const subscription = AccessibilityInfo.addEventListener('reduceTransparencyChanged', setReduceTransparency);
    return () => {
      live = false;
      subscription.remove();
    };
  }, [respectReduceTransparency]);

  const trackLayoutFor = useCallback((durationMs = 100): void => {
    'worklet';
    const duration = Number.isFinite(durationMs) ? Math.max(45, Math.min(30_000, durationMs)) : 100;
    remaining.set(Math.max(remaining.get(), duration));
  }, [remaining]);

  const invalidateLayout = useCallback((durationMs = 100): void => {
    scheduleOnUI(trackLayoutFor, durationMs);
  }, [trackLayoutFor]);

  useEffect(() => {
    stats.set(initialQuality(targetMs));
    if (frameEnabled) invalidateLayout(240);
  }, [frameEnabled, invalidateLayout, quality, stats, targetMs]);

  const onFrame = useCallback((info: { timeSincePreviousFrame: number | null }): void => {
    'worklet';
    if (remaining.get() <= 0) return;
    const elapsed = info.timeSincePreviousFrame ?? targetMs;
    remaining.set(Math.max(0, remaining.get() - Math.min(elapsed, 40)));
    const box = measure(root);
    if (!box || box.width <= 0 || box.height <= 0) return;
    const next = { x: box.pageX, y: box.pageY, width: box.width, height: box.height };
    if (!sameBounds(next, viewport.get())) viewport.set(next);
    if (adaptive && info.timeSincePreviousFrame !== null) {
      stats.set(stepQuality(stats.get(), elapsed, targetMs));
    }
    frame.set(frame.get() + 1);
  }, [adaptive, frame, remaining, root, stats, targetMs, viewport]);

  const frameCallback = useFrameCallback(onFrame, false);
  useEffect(() => {
    frameCallback.setActive(frameEnabled);
    return () => frameCallback.setActive(false);
  }, [frameCallback, frameEnabled, onFrame]);

  const report = useCallback((value: Tier | -1): void => {
    onQualityChange?.(value === -1 ? 'off' : TIER_NAMES[value]);
  }, [onQualityChange]);
  const hasQualityListener = onQualityChange !== undefined;
  const hasEffect = effect !== null;
  useAnimatedReaction(
    () => hasQualityListener && hasEffect ? tier.get() : -1,
    (value, previous) => {
      if (hasQualityListener && value !== previous) scheduleOnRN(report, value);
    },
  );

  const [r, g, b] = baseColor;
  const base = useMemo<[number, number, number, number]>(() =>
    [clampColor(r), clampColor(g), clampColor(b), 1], [r, g, b]);
  const backgroundColor = `rgb(${Math.round(base[0] * 255)}, ${Math.round(base[1] * 255)}, ${Math.round(base[2] * 255)})`;

  const handleLayout = useCallback((event: LayoutChangeEvent): void => {
    const { width, height } = event.nativeEvent.layout;
    setRect((previous) => previous.width === width && previous.height === height
      ? previous : { x: 0, y: 0, width, height });
    invalidateLayout();
    onLayout?.(event);
  }, [invalidateLayout, onLayout]);

  const context = useMemo<SceneContextValue>(() => ({
    image, fit, rect, base, effect, frame, viewport, tier, adaptive, density, invalidateLayout, trackLayoutFor,
  }), [image, fit, rect, base, effect, frame, viewport, tier, adaptive, density, invalidateLayout, trackLayoutFor]);
  return (
    <GlassSceneContext.Provider value={context}>
      <Animated.View {...viewProps} ref={root} collapsable={false} onLayout={handleLayout}
        style={[styles.scene, style, { backgroundColor, overflow: 'hidden' }]}>
        {image && rect.width > 0 && rect.height > 0 ? (
          <Canvas style={StyleSheet.absoluteFill} pointerEvents="none" accessible={false}>
            <Fill>
              <ImageShader image={image} rect={rect} fit={fit} tx="decal" ty="decal" sampling={LINEAR_SAMPLING} />
            </Fill>
          </Canvas>
        ) : null}
        {children}
      </Animated.View>
    </GlassSceneContext.Provider>
  );
}

const styles = StyleSheet.create({ scene: { flex: 1 } });
