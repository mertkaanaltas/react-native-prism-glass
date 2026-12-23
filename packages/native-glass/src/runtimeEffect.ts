import { Skia, type SkRuntimeEffect } from '@shopify/react-native-skia';
import { GLASS_SKSL } from './shader';

let compiled: SkRuntimeEffect | null | undefined;

export function getGlassEffect(): SkRuntimeEffect | null {
  if (compiled !== undefined) return compiled;
  try {
    compiled = Skia.RuntimeEffect.Make(GLASS_SKSL);
  } catch {
    compiled = null;
  }
  return compiled;
}
