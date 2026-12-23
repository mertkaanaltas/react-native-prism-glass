import React from 'react';
import { StyleSheet } from 'react-native';
import { GlassSurface, type GlassSurfaceProps } from './GlassSurface';

export function GlassCard({ style, radius = 28, ...props }: GlassSurfaceProps): React.JSX.Element {
  return <GlassSurface {...props} style={[styles.card, style]} radius={radius} />;
}

const styles = StyleSheet.create({ card: { padding: 19 } });
