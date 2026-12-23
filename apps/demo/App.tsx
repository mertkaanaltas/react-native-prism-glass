import React, { useMemo, useState } from 'react';
import { Platform, StatusBar, StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  GlassAccordion, GlassButton, GlassCard, GlassScene, GlassScrollView, GlassSwitch,
  type AccordionVariant, type GlassAccordionEntry, type GlassMaterial, type GlassQuality, type GlassQualityTier,
} from 'react-native-prism-glass';
import { createBackdrop } from './backdrop';

const options: readonly { quality: GlassQuality; label: string }[] = [
  { quality: 'auto', label: 'Otomatik' },
  { quality: 'high', label: 'Yüksek' },
  { quality: 'medium', label: 'Orta' },
  { quality: 'low', label: 'Düşük' },
  { quality: 'off', label: 'Kapalı' },
];
const tierLabels: Record<GlassQualityTier | 'off', string> = {
  high: 'Yüksek', medium: 'Orta', low: 'Düşük', off: 'Kapalı',
};

const content: readonly GlassAccordionEntry[] = [
  { id: 'refraction', title: 'Işık kırılması', content: 'Camın kenarlarında çizgilerin yönünü takip et. SkSL, eğimli yüzeyden geçen ışının yönünü Snell yasasıyla hesaplar ve arka planı bu konumdan örnekler.' },
  { id: 'elastic', title: 'Elastik deformasyon', content: 'Başlığa basılı tut veya kartlar arasında geç. Temas noktası camın yüzeyini bükerken genişleme ve yükseklik yay animasyonuyla değişir.' },
  { id: 'quality', title: 'Adaptif çizim', content: 'Otomatik mod, kare sürelerine ve yüzeyin piksel alanına göre daha az doku örneği kullanabilir. Kaliteyi elle değiştirerek görünümü karşılaştır.' },
];

const baseMaterial: GlassMaterial = { tint: [0.04, 0.10, 0.23, 0.41], blur: 1.8, dispersion: 0.047 };
const mono = Platform.select({ ios: 'Menlo', android: 'monospace' });
const labels = { previous: 'Önceki kart', next: 'Sonraki kart', close: 'Kartı kapat' };

function Demo(): React.JSX.Element {
  const safe = useSafeAreaInsets();
  const [quality, setQuality] = useState<GlassQuality>('auto');
  const [tier, setTier] = useState<GlassQualityTier | 'off'>('off');
  const [variant, setVariant] = useState<AccordionVariant>('pills');
  const [grid, setGrid] = useState(false);
  const [refraction, setRefraction] = useState(true);
  const image = useMemo(() => createBackdrop(grid), [grid]);
  const material = useMemo((): GlassMaterial => refraction
    ? baseMaterial : { ...baseMaterial, indexOfRefraction: 1, blur: 0, dispersion: 0 }, [refraction]);

  return (
    <GlassScene image={image} quality={quality} onQualityChange={setTier}>
      <StatusBar barStyle="light-content" translucent backgroundColor="transparent" />
      <GlassScrollView contentContainerStyle={[styles.scroll, { paddingTop: safe.top + 25, paddingBottom: safe.bottom + 24 }]}>
        <View style={styles.frame}>
          <View style={styles.heading}>
            <Text accessibilityRole="header" style={styles.title}>Prism Glass</Text>
            <Text style={styles.description}>Native cam ve ışık kırılması</Text>
          </View>

          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text accessibilityRole="header" style={styles.sectionTitle}>Accordion</Text>
            </View>
            <View style={styles.buttons}>
              <GlassButton material={material} accessibilityState={{ selected: variant === 'pills' }}
                onPress={() => setVariant('pills')} foregroundColor={variant === 'pills' ? '#9cecff' : '#eaf5ff'}>Haplar</GlassButton>
              <GlassButton material={material} accessibilityState={{ selected: variant === 'tiles' }}
                onPress={() => setVariant('tiles')} foregroundColor={variant === 'tiles' ? '#9cecff' : '#eaf5ff'}>Karolar</GlassButton>
            </View>
            <GlassAccordion items={content} variant={variant} multiple defaultValue={['refraction']}
              material={material} labels={labels} />
          </View>

          <GlassCard material={material} style={styles.settings}>
            <View style={styles.sectionHeader}>
              <Text accessibilityRole="header" style={styles.sectionTitle}>Çizim ayarları</Text>
              <Text accessibilityLabel={`Sahne kalite seviyesi ${tierLabels[tier]}`}
                accessibilityLiveRegion="polite" style={styles.readout}>{tierLabels[tier]}</Text>
            </View>
            <View style={styles.buttons}>
              {options.map((item) => (
                <GlassButton key={item.quality} radius={17} material={material}
                  accessibilityLabel={`Kalite, ${item.label}`} accessibilityState={{ selected: quality === item.quality }}
                  onPress={() => setQuality(item.quality)}
                  foregroundColor={quality === item.quality ? '#9cecff' : '#eaf5ff'}>{item.label}</GlassButton>
              ))}
            </View>
            <View style={styles.control}>
              <Text style={styles.settingLabel}>Kırılma</Text>
              <GlassSwitch accessibilityLabel="Işık kırılması" value={refraction}
                material={baseMaterial} onValueChange={setRefraction} />
            </View>
            <View style={styles.control}>
              <Text style={styles.settingLabel}>Test ızgarası</Text>
              <GlassSwitch accessibilityLabel="Test ızgarası" value={grid}
                material={baseMaterial} onValueChange={setGrid} />
            </View>
          </GlassCard>
        </View>
      </GlassScrollView>
    </GlassScene>
  );
}

export default function App(): React.JSX.Element {
  return <SafeAreaProvider><Demo /></SafeAreaProvider>;
}

const styles = StyleSheet.create({
  scroll: { flexGrow: 1, paddingHorizontal: 19 },
  frame: { alignSelf: 'center', width: '100%', maxWidth: 580, gap: 23 },
  heading: { gap: 5, paddingHorizontal: 5, paddingBottom: 5 },
  title: { color: '#f1f8ff', fontSize: 46, letterSpacing: -2.8, fontWeight: '700' },
  description: { color: '#a8c4e1', fontSize: 16 },
  section: { gap: 11 },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  sectionTitle: { color: '#f2f8ff', fontSize: 20, fontWeight: '600' },
  buttons: { flexDirection: 'row', gap: 7, flexWrap: 'wrap' },
  settings: { gap: 12 },
  settingLabel: { color: '#eef7ff', fontSize: 15, flex: 1 },
  control: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 12 },
  readout: { fontFamily: mono, color: '#b5eeff', fontSize: 12, flexShrink: 1 },
});
