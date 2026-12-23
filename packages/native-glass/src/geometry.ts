export interface GlassBounds {
  x: number;
  y: number;
  width: number;
  height: number;
}

export const EMPTY_BOUNDS: GlassBounds = { x: 0, y: 0, width: 0, height: 0 };

export function sameBounds(a: GlassBounds, b: GlassBounds): boolean {
  'worklet';
  return a.x === b.x && a.y === b.y && a.width === b.width && a.height === b.height;
}

export function inViewport(bounds: GlassBounds, viewport: GlassBounds, margin = 16): boolean {
  'worklet';
  return bounds.width > 0 && bounds.height > 0 && viewport.width > 0 && viewport.height > 0 &&
    bounds.x + bounds.width > -margin && bounds.y + bounds.height > -margin &&
    bounds.x < viewport.width + margin && bounds.y < viewport.height + margin;
}
