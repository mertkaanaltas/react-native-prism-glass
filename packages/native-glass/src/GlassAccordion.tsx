import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AccessibilityInfo, Pressable, StyleSheet, Text, View,
  type ColorValue, type LayoutChangeEvent, type StyleProp, type ViewStyle,
} from 'react-native';
import Animated, { ReduceMotion, useAnimatedStyle, useDerivedValue, useSharedValue, withSpring } from 'react-native-reanimated';
import { adjacentAccordion, normalizeAccordion, toggleAccordion, type AccordionVariant } from './accordionState';
import { useGlassSceneControls } from './GlassScene';
import { GlassSurface } from './GlassSurface';
import type { GlassMaterial } from './material';
import { useGlassPress } from './motion';

export interface GlassAccordionEntry {
  id: string;
  title: string;
  content: React.ReactNode;
}

export interface GlassAccordionLabels {
  previous: string;
  next: string;
  close: string;
}

export interface GlassAccordionProps {
  items: readonly GlassAccordionEntry[];
  variant?: AccordionVariant;
  multiple?: boolean;
  bounce?: boolean;
  value?: readonly string[];
  defaultValue?: readonly string[];
  onValueChange?: (value: string[]) => void;
  style?: StyleProp<ViewStyle>;
  material?: GlassMaterial;
  foregroundColor?: ColorValue;
  labels?: Partial<GlassAccordionLabels>;
}

const minHeader = 60;
const defaultOpen: readonly string[] = [];

export function GlassAccordion({
  items, variant = 'pills', multiple = false, bounce = true, value, defaultValue = defaultOpen,
  onValueChange, style, material, foregroundColor = '#f4f8ff', labels,
}: GlassAccordionProps): React.JSX.Element {
  const ids = useMemo(() => items.map((item) => item.id), [items]);
  const [internal, setInternal] = useState<readonly string[]>(defaultValue);
  const open = useMemo(() => normalizeAccordion(ids, value ?? internal, variant === 'pills' || !multiple),
    [ids, internal, multiple, value, variant]);
  const headers = useRef(new Map<string, React.ComponentRef<typeof View>>());
  const expectedFocus = useRef<{ id: string; open: boolean } | null>(null);
  const controls = useGlassSceneControls();

  useEffect(() => {
    const target = expectedFocus.current;
    if (!target || open.includes(target.id) !== target.open) return;
    expectedFocus.current = null;
    const frame = requestAnimationFrame(() => {
      const handle = headers.current.get(target.id);
      if (handle) AccessibilityInfo.sendAccessibilityEvent(handle, 'focus');
    });
    return () => cancelAnimationFrame(frame);
  }, [open]);

  const storeHeader = useCallback((id: string, node: React.ComponentRef<typeof View> | null): void => {
    if (node) headers.current.set(id, node);
    else headers.current.delete(id);
  }, []);

  function commit(next: string[], focus?: { id: string; open: boolean }): void {
    expectedFocus.current = focus ?? null;
    if (value === undefined) setInternal(next);
    controls.invalidateLayout(1200);
    onValueChange?.(next);
  }

  return (
    <View style={[styles.list, style]}>
      {items.map((item) => {
        const isOpen = open.includes(item.id);
        const prev = adjacentAccordion(ids, item.id, -1);
        const next = adjacentAccordion(ids, item.id, 1);
        return (
          <AccordionRow key={item.id} item={item} open={isOpen} variant={variant} bounce={bounce}
            material={material} foregroundColor={foregroundColor}
            previous={prev === undefined ? undefined : () => commit([prev], { id: prev, open: true })}
            next={next === undefined ? undefined : () => commit([next], { id: next, open: true })}
            close={() => commit(open.filter((id) => id !== item.id), { id: item.id, open: false })}
            toggle={() => commit(toggleAccordion(open, item.id, variant, multiple))}
            labels={labels} storeHeader={storeHeader} />
        );
      })}
    </View>
  );
}

interface RowProps {
  item: GlassAccordionEntry;
  open: boolean;
  variant: AccordionVariant;
  bounce: boolean;
  material?: GlassMaterial;
  foregroundColor: ColorValue;
  previous?: () => void;
  next?: () => void;
  close: () => void;
  toggle: () => void;
  labels?: Partial<GlassAccordionLabels>;
  storeHeader: (id: string, node: React.ComponentRef<typeof View> | null) => void;
}

function AccordionRow({
  item, open, variant, bounce, material, foregroundColor, previous, next, close, toggle, labels, storeHeader,
}: RowProps): React.JSX.Element {
  const pills = variant === 'pills';
  const progress = useSharedValue(open ? 1 : 0);
  const headerHeight = useSharedValue(minHeader);
  const bodyHeight = useSharedValue(0);
  const glass = useGlassPress();
  const { invalidateLayout } = useGlassSceneControls();

  useEffect(() => {
    progress.set(withSpring(open ? 1 : 0, {
      mass: 0.8, stiffness: 230, damping: bounce ? 16 : 31,
      overshootClamping: !bounce, reduceMotion: ReduceMotion.System,
    }));
    invalidateLayout(1200);
  }, [bounce, invalidateLayout, open, progress]);

  const row = useAnimatedStyle(() => ({
    height: headerHeight.get() + Math.max(0, progress.get() * bodyHeight.get()),
    marginVertical: pills ? 0 : 1 + Math.min(1, Math.max(0, progress.get())) * 4,
  }));
  const body = useAnimatedStyle(() => {
    const fraction = Math.min(1, Math.max(0, progress.get()));
    return {
      top: headerHeight.get(),
      opacity: Math.max(0, (fraction - 0.17) / 0.83),
      transform: [{ translateY: (1 - fraction) * 12 }],
    };
  });
  const chevron = useAnimatedStyle(() => ({
    transform: [{ rotate: `${Math.min(1, Math.max(0, progress.get())) * 180}deg` }],
  }));
  const inset = useDerivedValue(() => pills ? 15 * (1 - Math.min(1, Math.max(0, progress.get()))) : 0);
  const corner = useDerivedValue(() => {
    const fraction = Math.min(1, Math.max(0, progress.get()));
    return pills ? 32 - fraction * 5 : 16 + fraction * 9;
  });
  const touch = glass.motion.touch;
  const strain = useDerivedValue(() => {
    const fraction = progress.get();
    return Math.sin(Math.PI * fraction) * 0.64 + (touch?.get().pressure ?? 0) * 0.7;
  });

  const headerLayout = useCallback((event: LayoutChangeEvent): void => {
    headerHeight.set(event.nativeEvent.layout.height);
    invalidateLayout();
  }, [headerHeight, invalidateLayout]);
  const bodyLayout = useCallback((event: LayoutChangeEvent): void => {
    bodyHeight.set(event.nativeEvent.layout.height);
    invalidateLayout();
  }, [bodyHeight, invalidateLayout]);
  const headerRef = useCallback((node: React.ComponentRef<typeof View> | null): void => {
    storeHeader(item.id, node);
  }, [item.id, storeHeader]);

  return (
    <Animated.View style={[styles.row, row]}>
      <GlassSurface material={material} style={StyleSheet.absoluteFill}
        motion={{ ...glass.motion, corner, inset, strain }}>
        <Pressable ref={headerRef} accessibilityRole="button" accessibilityState={{ expanded: open }}
          accessibilityLabel={item.title} onPress={toggle} onLayout={headerLayout}
          onAccessibilityEscape={open ? close : undefined}
          onPressIn={glass.onPressIn} onPressOut={glass.onPressOut}
          style={({ pressed }) => [styles.header, pills && styles.pillHeader, pressed && styles.pressed]}>
          <Text pointerEvents="none" style={[styles.title, { color: foregroundColor }]}>{item.title}</Text>
          <Animated.Text pointerEvents="none" accessible={false}
            style={[styles.chevron, { color: foregroundColor }, chevron]}>⌄</Animated.Text>
        </Pressable>
        <Animated.View pointerEvents={open ? 'auto' : 'none'} accessibilityElementsHidden={!open}
          importantForAccessibility={open ? 'auto' : 'no-hide-descendants'} onLayout={bodyLayout}
          style={[styles.body, body]}>
          {typeof item.content === 'string'
            ? <Text style={[styles.copy, { color: foregroundColor }]}>{item.content}</Text> : item.content}
          {pills ? (
            <View style={styles.actions}>
              <AccordionAction onPress={previous} label={labels?.previous ?? 'Previous card'}
                onEscape={close} color={foregroundColor} icon="↑" />
              <AccordionAction onPress={next} label={labels?.next ?? 'Next card'}
                onEscape={close} color={foregroundColor} icon="↓" />
              <AccordionAction onPress={close} label={labels?.close ?? 'Close card'}
                onEscape={close} color={foregroundColor} icon="×" />
            </View>
          ) : null}
        </Animated.View>
      </GlassSurface>
    </Animated.View>
  );
}

function AccordionAction({ icon, label, color, onPress, onEscape }: {
  icon: string;
  label: string;
  color: ColorValue;
  onPress?: () => void;
  onEscape: () => void;
}): React.JSX.Element {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} disabled={!onPress}
      accessibilityState={{ disabled: !onPress }} onAccessibilityEscape={onEscape}
      onPress={onPress} style={({ pressed }) => [styles.action, !onPress && styles.unavailable, pressed && styles.pressed]}>
      <Text accessible={false} style={[styles.actionIcon, { color }]}>{icon}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  list: { gap: 8 },
  row: { overflow: 'hidden' },
  header: { minHeight: minHeader, paddingHorizontal: 18, paddingVertical: 12, flexDirection: 'row', alignItems: 'center', gap: 12 },
  pillHeader: { paddingHorizontal: 33 },
  title: { flex: 1, fontSize: 17, fontWeight: '600' },
  chevron: { fontSize: 24, lineHeight: 28, width: 24, textAlign: 'center' },
  pressed: { opacity: 0.82 },
  body: { position: 'absolute', left: 0, right: 0, paddingHorizontal: 24, paddingTop: 2, paddingBottom: 18, gap: 14 },
  copy: { fontSize: 15, lineHeight: 22 },
  actions: { flexDirection: 'row', gap: 7, flexWrap: 'wrap' },
  action: {
    minWidth: 48, minHeight: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center',
    backgroundColor: 'rgba(225,243,255,0.12)', borderColor: 'rgba(230,247,255,0.24)', borderWidth: StyleSheet.hairlineWidth,
  },
  actionIcon: { fontSize: 24, lineHeight: 27, fontWeight: '500' },
  unavailable: { opacity: 0.42 },
});
