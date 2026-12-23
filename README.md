# Prism Glass

Refractive buttons, switches, cards and accordions for React Native. Prism Glass draws a shared image behind the controls and uses a Skia shader to bend its pixels around each edge. Reanimated drives the press and expansion effects.

[Interactive web demo](https://mertkaanaltas.github.io/react-native-prism-glass/) · [Türkçe](README.tr.md) · [Component API and examples (Turkish)](packages/native-glass/README.md)

![Prism Glass accordion expanding over a striped background](docs/prism.gif)

The GIF uses the library’s SkSL shader in CanvasKit. The interactive browser demo simulates the effect with Canvas 2D. Use the Expo app to evaluate native rendering.

## Try the Expo demo

Use Node.js 22.13+ and npm from the repository root.

```sh
npm install
npm start
```

For native builds, run `npm run ios` with Xcode or `npm run android` with the Android SDK. The demo targets Expo SDK 57 and React Native 0.86 with the New Architecture.

Enable the test grid and toggle refraction. Look at the grid lines near the curved edges as you press a control. Compare automatic quality with the fixed settings during scrolling.

## Use in another app

Run `npm run pack:glass` in this workspace. Copy the resulting tarball to your Expo app and run these commands there.

```sh
npx expo install @shopify/react-native-skia react-native-reanimated react-native-worklets
npm install ./react-native-prism-glass-0.1.0.tgz
```

Provide your own backdrop image. The shader samples this image only. Arbitrary native views behind the scene are outside its input.

```tsx
import { useImage } from '@shopify/react-native-skia';
import { GlassAccordion, GlassScene, GlassScrollView } from 'react-native-prism-glass';

export default function Screen() {
  const image = useImage(require('./assets/backdrop.jpg'));

  return (
    <GlassScene image={image} fit="cover" quality="auto">
      <GlassScrollView contentContainerStyle={{ padding: 24 }}>
        <GlassAccordion
          defaultValue={['route']}
          items={[
            { id: 'route', title: 'Route', content: 'Coastal walk.' },
            { id: 'time', title: 'Duration', content: 'About 45 minutes.' },
          ]}
        />
      </GlassScrollView>
    </GlassScene>
  );
}
```


## Contributing

Run these checks before opening a pull request.

```sh
npm run typecheck
npm test
npm run test:shader
```

The core tests cover accordion state, viewport culling, material bounds and adaptive quality. The shader tests compile SkSL with CanvasKit and check rendered pixels. Native frame rates and accessibility still need device testing.

For rendering issues, include the device, OS, Skia version, quality setting and steps to reproduce with the demo grid.
