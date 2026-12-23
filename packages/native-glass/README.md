# react-native-prism-glass

React Native için kırılmalı cam yüzeyler ve elastik bileşenler. iOS ve Android’de çizimi React Native Skia, hareketi Reanimated ve Worklets yürütür.

## Kurulum

Expo projesinde paketi uyumlu peer bağımlılıklarıyla birlikte kur.

```sh
npx expo install @shopify/react-native-skia react-native-reanimated react-native-worklets
npm install ./react-native-prism-glass-0.1.0.tgz
```

Demo sürüm seti Expo SDK 57, React 19.2.3, React Native 0.86.0, Skia 2.6.2, Reanimated 4.5.0 ve Worklets 0.10.0. Reanimated 4 için React Native New Architecture gerekir. Bare React Native’de peer bağımlılıkları uygulamaya ekle, Babel eklenti listesine `react-native-worklets/plugin` eklentisini en sona koy ve native uygulamayı yeniden derle. Expo, Worklets Babel eklentisini kendi Babel preset’iyle ayarlar.

## Örnek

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
            { id: 'route', title: 'Rota', content: 'Kıyı boyunca yürüyüş.' },
            { id: 'time', title: 'Süre', content: 'Yaklaşık 45 dakika.' },
          ]}
        />
      </GlassScrollView>
    </GlassScene>
  );
}
```

## Bileşenler ve API

| API | Kullanım |
| --- | --- |
| `GlassScene` | `image` olarak bir `SkImage` alır ve onu camların altına çizer. `fit`, `baseColor`, `quality`, `targetFrameRate` ve `onQualityChange` sunar. |
| `GlassScrollView` | Sahne içinde kaydırma sırasında ölçümleri UI iş parçacığında günceller. `onScrollOffset` ile özel bir UI worklet’i kabul eder. |
| `GlassSurface` | Kendi bileşenini oluşturmak için native View özellikleri, `radius`, `material`, `fallbackColor` ve Reanimated shared value alan `motion` verir. |
| `GlassCard` | İç boşluğu olan `GlassSurface`. |
| `GlassButton` | Pressable özelliklerini taşır, basılı tutulan noktada yüzeyi deforme eder. Dış görünüm için `containerStyle` kullanılır. |
| `GlassSwitch` | `value` veya `defaultValue` ile kullanılan, `onValueChange` çağıran erişilebilir anahtar. |
| `GlassAccordion` | Benzersiz `id`, `title` ve React içeriği alan `items` listesi. `value` veya `defaultValue` ile kontrol edilir. |
| `useGlassSceneControls` | Özel yerleşim animasyonunda JS tarafında `invalidateLayout(ms)`, worklet içinde `trackLayoutFor(ms)` çağrılır. |

Accordion varsayılan `pills` modunda tek kart açar ve önceki, sonraki, kapat kontrollerini sunar. `variant="tiles"` ile karo düzeni, `multiple` ile birden çok açık karo kullanılabilir. `bounce={false}` yay taşmasını kapatır. `labels` alanıyla gezinme ve kapatma düğmelerinin ekran okuyucu etiketleri çevrilebilir.

`GlassMotion` alanları `touch`, `strain`, `inset` ve `corner`. `touch` yüzeye göre yerel `x/y` ve normalize `pressure` içerir. `inset` yatay daralmayı, `corner` köşe yarıçapını kontrol eder. Özel girişte hareket devam ettiği sürece ölçüm zaman penceresini yenile.

| `GlassMaterial` | Varsayılan | Etki |
| --- | --- | --- |
| `indexOfRefraction` | 1.46 | Snell yasasındaki kırılma indisi. 1 değeri optik sapmayı kaldırır. |
| `thickness` | 18 | Işının cam içindeki yol uzunluğu, dp. |
| `backdropDistance` | 10 | Cam arkasındaki varsayılan hava aralığı, dp. |
| `bevel` | 21 | Eğilen kenarın genişliği, dp. |
| `blur` | 2.3 | Orta ve yüksek kalite filtre yarıçapı, dp. |
| `dispersion` | 0.025 | Yüksek kalitede renk kanalları arasındaki indis farkı. |
| `deformation` | 0.76 | Elastik şekil ve basınç etkisi. |
| `tint` | `[0.64, 0.82, 1, 0.16]` | Normalize sRGB ve alfa karışımı. |

## Çizim modeli

Bir sahne ortak bir doku tutar. Her cam yerel Canvas koordinatını sahne koordinatına çevirir. SkSL, yuvarlatılmış kontur, yay esnemesi ve temas basıncından bir yüzey normali çıkarır. Sanal ışın kavisli cam girişinde ve düz arka yüzde Snell yasasıyla kırılır. Çıkış konumu arka plan dokusundan okunur. Kenardaki Fresnel yansıması ve iç yansıma görsel olarak yaklaşık hesaplanır. Sistem tam 3B ışın izlemesi yerine tek derinlik düzlemine sahip 2B bir mercek modeli kullanır.

`GlassScene` için yerel bir görsel veya uygulamanın hazırladığı bir Skia sahne karesi verilebilir. Yüzeyler üst üste geldiğinde her yüzey aynı sahne dokusundan okur. Z-order ile arkada duran rastgele native View’ların, kamera akışının veya video katmanının kendiliğinden yakalanması bu API’nin kapsamında değildir. Bu tür içeriği camın arkasına almak için uygulamanın ayrı bir Skia görüntüsü sağlayabilmesi gerekir.

## Kalite ve erişilebilirlik

| Mod | Piksel başına arka plan örneği | İşlem |
| --- | --- | --- |
| Yüksek | En çok 7 | RGB saçılması ve dört ek filtre örneği |
| Orta | En çok 3 | İki ek filtre örneği |
| Düşük | 1 | Optik kırılma ve kenar aydınlatması |
| Kapalı | 0 | Okunabilir katı cam yüzey |

Otomatik kalite, hareket sırasında UI kare sürelerini izler ve kademeyi histerezisle değiştirir. Ayrıca fiziksel piksel alanı büyük yüzeyleri ayrı ayrı sınırlar. `onQualityChange`, piksel sınırı uygulanmadan önceki sahne kademesini bildirir. Elle seçilen kademeler piksel sınırını atlar. Ölçüm çalışma penceresi kapandıktan sonra Canvas konumlarını tekrar hesaplamaz. Ekranın dışındaki camların Canvas’ları kaldırılır ve arka plana geçildiğinde kare izleme durur.

iOS Reduce Transparency etkinse veya sahne dokusu/SkSL etkisi hazır değilse katı yüzey görünümü kullanılır. Reanimated sistemdeki Reduce Motion tercihine uyar. Ekran okuyucular etkileşimleri native düğme, anahtar ve genişletilebilir başlık olarak görür. Okunabilirlik için kendi arka planına göre `tint` ve ön plan rengini ayarla.

[Skia SkSL ve Runtime Effects](https://skia.org/docs/user/sksl/) · [Reanimated uyumluluğu](https://docs.swmansion.com/react-native-reanimated/docs/guides/compatibility/)
