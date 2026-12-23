import { PaintStyle, Skia, type SkImage } from '@shopify/react-native-skia';

const width = 600;
const height = 940;

export function createBackdrop(grid: boolean): SkImage | null {
  const surface = Skia.Surface.Make(width, height);
  if (!surface) return null;
  const canvas = surface.getCanvas();
  const paint = Skia.Paint();
  paint.setAntiAlias(true);
  paint.setColor(Skia.Color('#071426'));
  canvas.drawRect(Skia.XYWHRect(0, 0, width, height), paint);

  if (grid) {
    for (let y = 0; y < height; y += 26) {
      for (let x = 0; x < width; x += 26) {
        const filled = (x / 26 + y / 26) % 2 === 0;
        paint.setColor(Skia.Color(filled ? '#456294' : '#17243b'));
        canvas.drawRect(Skia.XYWHRect(x, y, 26, 26), paint);
      }
    }
    paint.setStyle(PaintStyle.Stroke);
    paint.setStrokeWidth(2);
    paint.setColor(Skia.Color('#70d4eb'));
    for (let i = 24; i < width; i += 78) {
      canvas.drawLine(i, 0, i + 220, height, paint);
    }
  } else {
    const glows = [
      { x: 412, y: 330, rx: 350, ry: 238, color: '17,121,174' },
      { x: 493, y: 520, rx: 240, ry: 181, color: '56,105,227' },
      { x: 18, y: 866, rx: 240, ry: 217, color: '158,64,102' },
    ];
    for (const glow of glows) {
      for (let layer = 18; layer >= 1; layer -= 1) {
        const scale = layer / 18;
        const rx = glow.rx * scale;
        const ry = glow.ry * scale;
        paint.setColor(Skia.Color(`rgba(${glow.color},${0.018 + (1 - scale) * 0.045})`));
        canvas.drawOval(Skia.XYWHRect(glow.x - rx, glow.y - ry, rx * 2, ry * 2), paint);
      }
    }

    paint.setStyle(PaintStyle.Stroke);
    for (let line = 0; line < 53; line += 1) {
      const path = Skia.Path.Make();
      const y = 210 + line * 10.6;
      path.moveTo(-45, y + 151);
      path.cubicTo(120, y + 162, 175, y - 174, 367, y - 103);
      path.cubicTo(489, y - 58, 518, y + 75, 660, y - 13);
      const highlight = line % 8 === 0;
      paint.setStrokeWidth(highlight ? 1.8 : 0.9);
      paint.setColor(Skia.Color(highlight ? 'rgba(127,225,250,0.46)' : 'rgba(108,172,244,0.20)'));
      canvas.drawPath(path, paint);
    }
  }
  surface.flush();
  return surface.makeImageSnapshot();
}
