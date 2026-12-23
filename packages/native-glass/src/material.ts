export type GlassTint = readonly [red: number, green: number, blue: number, alpha: number];

export interface GlassMaterial {
  indexOfRefraction?: number;
  thickness?: number;
  backdropDistance?: number;
  bevel?: number;
  blur?: number;
  dispersion?: number;
  deformation?: number;
  tint?: GlassTint;
}

export type ResolvedMaterial = Required<GlassMaterial>;

export const defaultGlassMaterial: Readonly<ResolvedMaterial> = {
  indexOfRefraction: 1.46,
  thickness: 18,
  backdropDistance: 10,
  bevel: 21,
  blur: 2.3,
  dispersion: 0.025,
  deformation: 0.76,
  tint: [0.64, 0.82, 1, 0.16],
};

function bounded(input: number | undefined, fallback: number, min: number, max: number): number {
  return typeof input === 'number' && Number.isFinite(input)
    ? Math.max(min, Math.min(max, input))
    : fallback;
}

export function resolveMaterial(material?: GlassMaterial): ResolvedMaterial {
  const d = defaultGlassMaterial;
  return {
    indexOfRefraction: bounded(material?.indexOfRefraction, d.indexOfRefraction, 1, 2.4),
    thickness: bounded(material?.thickness, d.thickness, 0, 80),
    backdropDistance: bounded(material?.backdropDistance, d.backdropDistance, 0, 50),
    bevel: bounded(material?.bevel, d.bevel, 2, 70),
    blur: bounded(material?.blur, d.blur, 0, 16),
    dispersion: bounded(material?.dispersion, d.dispersion, 0, 0.085),
    deformation: bounded(material?.deformation, d.deformation, 0, 1.5),
    tint: [
      bounded(material?.tint?.[0], d.tint[0], 0, 1),
      bounded(material?.tint?.[1], d.tint[1], 0, 1),
      bounded(material?.tint?.[2], d.tint[2], 0, 1),
      bounded(material?.tint?.[3], d.tint[3], 0, 1),
    ],
  };
}
