export type GlassQuality = 'auto' | 'high' | 'medium' | 'low' | 'off';
export type GlassQualityTier = 'high' | 'medium' | 'low';
export type Tier = 0 | 1 | 2;

export type QualityState = {
  tier: Tier;
  average: number;
  slowFrames: number;
  fastFrames: number;
  cooldown: number;
};

export const TIER_NAMES: readonly GlassQualityTier[] = ['low', 'medium', 'high'];

export function initialQuality(targetMs: number): QualityState {
  'worklet';
  return { tier: 2, average: targetMs, slowFrames: 0, fastFrames: 0, cooldown: 0 };
}

export function stepQuality(state: QualityState, frameMs: number, targetMs: number): QualityState {
  'worklet';
  if (!Number.isFinite(frameMs) || frameMs <= 0) return state;

  if (frameMs > 140) {
    return { ...state, average: targetMs, slowFrames: 0, fastFrames: 0 };
  }

  const average = state.average * 0.86 + Math.min(frameMs, targetMs * 3) * 0.14;
  const cooldown = Math.max(0, state.cooldown - frameMs);
  const slow = average > targetMs * 1.22;
  const fast = average < targetMs * 1.08;
  const slowFrames = slow ? state.slowFrames + 1 : 0;
  const fastFrames = fast ? state.fastFrames + 1 : 0;

  if (cooldown === 0 && slowFrames >= 8 && state.tier > 0) {
    return { tier: state.tier === 2 ? 1 : 0, average, slowFrames: 0, fastFrames: 0, cooldown: 420 };
  }
  if (cooldown === 0 && fastFrames >= 72 && state.tier < 2) {
    return { tier: state.tier === 0 ? 1 : 2, average, slowFrames: 0, fastFrames: 0, cooldown: 700 };
  }
  return { tier: state.tier, average, slowFrames, fastFrames, cooldown };
}

export function fixedTier(quality: GlassQuality): Tier {
  'worklet';
  return quality === 'low' ? 0 : quality === 'medium' ? 1 : 2;
}

export function budgetTier(tier: Tier, width: number, height: number, dpr: number): Tier {
  'worklet';
  const pixels = width * height * dpr * dpr;
  if (pixels > 950_000) return 0;
  if (pixels > 440_000 && tier === 2) return 1;
  return tier;
}
