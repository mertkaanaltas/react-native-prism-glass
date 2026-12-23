import { Canvas, Fill, ImageShader, Shader, type Uniforms } from '@shopify/react-native-skia';
import React, { useCallback, useMemo, useRef, useState } from 'react';
import { StyleSheet, type View, type ColorValue, type LayoutChangeEvent, type ViewProps } from 'react-native';
import Animated, { measure, useAnimatedReaction, useAnimatedRef, useAnimatedStyle, useDerivedValue, useSharedValue, type SharedValue } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { LINEAR_SAMPLING, useGlassScene } from './GlassScene';
import { EMPTY_BOUNDS, inViewport, sameBounds, type GlassBounds } from './geometry';
import { resolveMaterial, type GlassMaterial } from './material';
import { budgetTier } from './quality';

export interface GlassTouch {
  x: number;
  y: number;
  pressure: number;
}

export interface GlassMotion {
  touch?: SharedValue<GlassTouch>;
  strain?: SharedValue<number>;
  inset?: SharedValue<number>;
  corner?: SharedValue<number>;
}

export interface GlassSurfaceProps extends ViewProps {
  radius?: number;
  material?: GlassMaterial;
  motion?: GlassMotion;
  fallbackColor?: ColorValue;
}

export function GlassSurface({
  radius = 24, material, motion, fallbackColor = '#243650', children, style, onLayout, ...viewProps
}: GlassSurfaceProps): React.JSX.Element {
  const scene = useGlassScene();
  const sceneFrame = scene?.frame;
  const sceneViewport = scene?.viewport;
  const sceneTier = scene?.tier;
  const adaptive = scene?.adaptive ?? false;
  const density = scene?.density ?? 1;
  const effect = scene?.effect;
  const active = Boolean(effect && scene?.image);
  const ref = useAnimatedRef<View>();
  const box = useSharedValue<GlassBounds>(EMPTY_BOUNDS);
  const [visible, setVisible] = useState(false);
  const m = useMemo(() => resolveMaterial(material), [material]);
  const base = scene?.base ?? [0, 0, 0, 1];
  const touch = motion?.touch;
  const strain = motion?.strain;
  const inset = motion?.inset;
  const animatedCorner = motion?.corner;
  const corner = Number.isFinite(radius) ? Math.max(0, radius) : 24;

  useAnimatedReaction(
    () => active ? sceneFrame?.get() ?? 0 : 0,
    (revision) => {
      if (!revision || !sceneViewport) return;
      const viewport = sceneViewport.get();
      const surface = measure(ref);
      const next = surface ? {
        x: surface.pageX - viewport.x, y: surface.pageY - viewport.y,
        width: surface.width, height: surface.height,
      } : EMPTY_BOUNDS;
      if (!sameBounds(next, box.get())) box.set(next);
    },
  );

  useAnimatedReaction(
    () => active && Boolean(sceneViewport && inViewport(box.get(), sceneViewport.get())),
    (value, previous) => {
      if (value !== previous) scheduleOnRN(setVisible, value);
    },
  );

  const uniforms = useDerivedValue<Uniforms>(() => {
    const { x, y, width, height } = box.get();
    const point = touch?.get();
    const tier = sceneTier?.get() ?? 2;
    return {
      uOrigin: [x, y],
      uGeometry: [width, height, animatedCorner?.get() ?? corner, (strain?.get() ?? point?.pressure ?? 0) * m.deformation],
      uInset: inset?.get() ?? 0,
      uTouch: [point?.x ?? 0, point?.y ?? 0, (point?.pressure ?? 0) * m.deformation],
      uOptics: [m.indexOfRefraction, m.thickness, m.backdropDistance, m.bevel],
      uDetail: [m.blur, m.dispersion, adaptive ? budgetTier(tier, width, height, density) : tier],
      uTint: [...m.tint],
      uBase: base,
    };
  });

  const fallbackStyle = useAnimatedStyle(() => ({
    borderRadius: animatedCorner?.get() ?? corner,
    left: inset?.get() ?? 0,
    right: inset?.get() ?? 0,
  }));
  const invalidateLayout = scene?.invalidateLayout;
  const lastInvalidation = useRef(0);
  const handleLayout = useCallback((event: LayoutChangeEvent): void => {
    // React Native can emit layout events on every animated height change.
    // The scene's existing motion window already covers those frames.
    const now = Date.now();
    if (now - lastInvalidation.current >= 52) {
      lastInvalidation.current = now;
      invalidateLayout?.(100);
    }
    onLayout?.(event);
  }, [invalidateLayout, onLayout]);

  return (
    <Animated.View {...viewProps} ref={ref} collapsable={false} style={style} onLayout={handleLayout}>
      {visible && effect && scene?.image && scene.rect.width > 0 && scene.rect.height > 0 ? (
        <Canvas style={StyleSheet.absoluteFill} pointerEvents="none" accessible={false}>
          <Fill>
            <Shader source={effect} uniforms={uniforms}>
              <ImageShader image={scene.image} rect={scene.rect} fit={scene.fit}
                tx="decal" ty="decal" sampling={LINEAR_SAMPLING} />
            </Shader>
          </Fill>
        </Canvas>
      ) : (
        <Animated.View pointerEvents="none" accessible={false} style={[StyleSheet.absoluteFill, styles.fallback,
          { backgroundColor: fallbackColor }, fallbackStyle]} />
      )}
      {children}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  fallback: { borderWidth: StyleSheet.hairlineWidth, borderColor: 'rgba(219,234,255,0.35)' },
});
