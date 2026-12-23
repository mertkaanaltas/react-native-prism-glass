const assert = require('node:assert/strict');
const { test } = require('node:test');
const initializeCanvasKit = require('canvaskit-wasm');
const { GLASS_SKSL } = require('../packages/native-glass/dist/shader.js');

const kit = initializeCanvasKit();
const width = 112;
const height = 84;

function render(CK, effect, options = {}) {
  const {
    origin = [0, 0], ior = 1.46, thickness = 18, gap = 10, tier = 2, inset = 0,
    strain = 0, touch = [0, 0, 0], blur = 0, dispersion = 0,
  } = options;

  const checker = CK.MakeSurface(160, 120);
  assert.ok(checker);
  const backdrop = checker.getCanvas();
  const sourcePaint = new CK.Paint();
  sourcePaint.setColor(CK.Color(16, 49, 132));
  backdrop.drawRect(CK.LTRBRect(0, 0, 160, 120), sourcePaint);
  sourcePaint.setColor(CK.Color(244, 85, 19));
  for (let x = 0; x < 160; x += 8) backdrop.drawRect(CK.LTRBRect(x, 0, x + 4, 120), sourcePaint);
  const image = checker.makeImageSnapshot();
  const child = image.makeShaderOptions(CK.TileMode.Clamp, CK.TileMode.Clamp, CK.FilterMode.Linear, CK.MipmapMode.None);
  const lens = effect.makeShaderWithChildren([
    ...origin, width, height, 23, strain, inset, ...touch,
    ior, thickness, gap, 20, blur, dispersion, tier, 0, 0, 0, 0, 0, 0, 0, 1,
  ], [child]);
  assert.ok(lens);

  const output = CK.MakeSurface(width, height);
  assert.ok(output);
  const canvas = output.getCanvas();
  const glassPaint = new CK.Paint();
  glassPaint.setShader(lens);
  canvas.drawRect(CK.LTRBRect(0, 0, width, height), glassPaint);
  const pixels = canvas.readPixels(0, 0, {
    width, height, colorType: CK.ColorType.RGBA_8888, alphaType: CK.AlphaType.Unpremul, colorSpace: CK.ColorSpace.SRGB,
  });
  assert.ok(pixels instanceof Uint8Array);
  for (const resource of [glassPaint, lens, child, image, sourcePaint, checker, output]) resource.delete();
  return pixels;
}

function pixel(pixels, x, y) {
  return Array.from(pixels.slice((y * width + x) * 4, (y * width + x) * 4 + 4));
}

test('SkSL compiles, masks the contour and reflects scene origin and optical displacement', async () => {
  const CK = await kit;
  const effect = CK.RuntimeEffect.Make(GLASS_SKSL);
  assert.ok(effect, 'Skia must compile the same shader shipped to devices');
  try {
    const base = render(CK, effect, { thickness: 0, gap: 0 });
    const shifted = render(CK, effect, { origin: [4, 0], thickness: 0, gap: 0 });
    const lens = render(CK, effect, { thickness: 36, gap: 17 });
    const noIndex = render(CK, effect, { ior: 1, thickness: 0, gap: 0 });
    const unityLens = render(CK, effect, { ior: 1, thickness: 36, gap: 17 });
    assert.equal(pixel(lens, 0, 0)[3], 0);
    assert.equal(pixel(lens, 54, 41)[3], 255);
    assert.notDeepEqual(pixel(base, 54, 41), pixel(shifted, 54, 41));
    assert.deepEqual(pixel(base, 54, 41), pixel(lens, 54, 41));
    assert.notDeepEqual(base, lens);
    assert.deepEqual(noIndex, unityLens);
  } finally {
    effect.delete();
  }
});

test('quality variants render and released, pressed and pill geometries have distinct output', async () => {
  const CK = await kit;
  const effect = CK.RuntimeEffect.Make(GLASS_SKSL);
  assert.ok(effect);
  try {
    const photos = [0, 1, 2].map((tier) => render(CK, effect, { tier, blur: 2.3, dispersion: 0.045 }));
    assert.notDeepEqual(photos[0], photos[1]);
    assert.notDeepEqual(photos[1], photos[2]);
    const relaxed = render(CK, effect);
    const pressured = render(CK, effect, { strain: 0.85, touch: [48, 14, 0.8] });
    const pill = render(CK, effect, { inset: 15 });
    assert.notDeepEqual(relaxed, pressured);
    assert.equal(pixel(relaxed, 8, 40)[3], 255);
    assert.equal(pixel(pill, 8, 40)[3], 0);
  } finally {
    effect.delete();
  }
});
