# Prism Glass

Bağımsız React Native Liquid Glass projesi. TypeScript bileşenlerini, Skia/SkSL optik motorunu, Reanimated animasyonlarını ve iOS/Android için Expo demo uygulamasını içerir.

## Demoyu çalıştır

Komutları Node 22.13+ ve npm ile proje kökünde çalıştır.

```sh
npm install
npm start
```

Expo SDK 57 ile uyumlu Expo Go cihazında QR kodunu aç. Yerel native derleme için Xcode ve bir iOS simulator ya da Android SDK ve bir emulator/cihaz kurulu olmalı.

```sh
npm run ios
npm run android
```

| Demo kontrolü | Gözlem |
| --- | --- |
| Haplar / Karolar | Hapların genişleyip karta dönüşmesi ve birbirinden bağımsız açılabilen karolar |
| Önceki / Sonraki / Kapat | Açık karttan diğer karta geçiş ve başlığa dönen erişilebilirlik odağı |
| Kırılma + Test ızgarası | Cam ortasındaki düz çizgiler ve eğimli kenarlardaki örnekleme sapması |
| Otomatik / Yüksek / Orta / Düşük / Kapalı | Filtre, renk saçılması ve katı yüzey görünümünün karşılaştırılması |

## Proje düzeni

| Dizin | İçerik |
| --- | --- |
| [packages/native-glass](packages/native-glass) | Tüketici paketi, TypeScript API’si ve SkSL motoru |
| [apps/demo](apps/demo) | Native Expo demo uygulaması |
| [tests](tests) | Durum, geometri, kalite ve SkSL piksel testleri |

Kütüphaneyi mevcut bir React Native uygulamasına eklemek için [paket dokümantasyonuna](packages/native-glass/README.md) bak.

## Geliştirme ve paketleme

```sh
npm run typecheck
npm test
npm run test:shader
npm run pack:glass -- --dry-run
npm run pack:glass
```

`npm test` Node birim testlerini çalıştırır. `npm run test:shader` CanvasKit ile cihazlara gönderilen SkSL’i derler ve render çıktısından piksel kontrolleri yapar. CanvasKit sadece geliştirme/test bağımlılığıdır. Cihaz çizim yolunu ve GPU performansını değerlendirmek için gerçek iOS ve Android üzerinde release derlemesi gerekir.


## Cihaz doğrulaması

1. iOS ve Android’de test ızgarasını aç. Kırılmayı açıp kapatarak kenar sapmasını karşılaştır. Bir başlığı basılı tutup bırak.
2. Accordion açıkken kaydır, ekranı döndür ve arka plandan geri dön. Cam ve ızgara aynı koordinat sisteminde kalmalı. Uzun metin ve büyük yazı boyutuyla taşmayı kontrol et.
3. VoiceOver veya TalkBack ile bir kartı aç, sonraki karta geç ve kapat. Daraltılan gövde odak sırasından çıkmalı. iOS’ta Reduce Transparency ve sistemde Reduce Motion ile tekrar dene.
4. Release derlemesinde aynı kaydırma ve açma akışını Otomatik, Yüksek ve Düşük modlarda karşılaştır. Cihaz, yenileme hızı, FPS ve geciken kareleri birlikte kaydet. Android’de Perfetto, iOS’ta Instruments ile ölçüm al.

Accordion davranış referansı. [Liquid Glass UI Accordion](https://liquidglass.onemorethink.dev/tr/docs/accordion)
