import React from 'react';
import type { ScrollViewProps } from 'react-native';
import Animated, { useAnimatedScrollHandler } from 'react-native-reanimated';
import { useGlassSceneControls } from './GlassScene';

export interface GlassScrollViewProps extends Omit<ScrollViewProps, 'onScroll'> {
  /** Optional UI worklet that receives the native scroll offsets in points. */
  onScrollOffset?: (x: number, y: number) => void;
}

export function GlassScrollView({
  onScrollOffset, scrollEventThrottle = 16, ...props
}: GlassScrollViewProps): React.JSX.Element {
  const { trackLayoutFor } = useGlassSceneControls();
  const onScroll = useAnimatedScrollHandler(({ contentOffset }) => {
    'worklet';
    trackLayoutFor(120);
    onScrollOffset?.(contentOffset.x, contentOffset.y);
  });
  return <Animated.ScrollView {...props} onScroll={onScroll} scrollEventThrottle={scrollEventThrottle} />;
}
