import React from 'react';
import { StyleSheet, View } from 'react-native';
import AppText, { TextTone } from '../AppText';
import Card from '../Card';
import { useTheme } from '../../utils/provider/themeProvider';
import { responsiveSize as rs } from '../../res';

export interface StatItem {
  label: string;
  value: string;
  tone?: TextTone;
  sub?: string;
}

/** A card split into equal columns: AMOUNT | TENURE | EMI. */
export const StatStrip: React.FC<{ items: StatItem[] }> = ({ items }) => {
  const { theme: { themeColor: c } } = useTheme();
  return (
    <Card padded={false} style={styles.strip}>
      {items.map((it, i) => (
        <View key={it.label} style={[styles.cell, i > 0 && { borderLeftWidth: 1, borderLeftColor: c.borderSubtle }]}>
          <AppText variant="caps" tone="muted" numberOfLines={1}>{it.label}</AppText>
          <AppText variant="h" num tone={it.tone} numberOfLines={1} adjustsFontSizeToFit>{it.value}</AppText>
          {it.sub ? <AppText variant="caption" tone="muted" numberOfLines={1}>{it.sub}</AppText> : null}
        </View>
      ))}
    </Card>
  );
};

/** Standalone metric card (Home tiles, centre summary). */
export const StatTile: React.FC<StatItem & { onPress?: () => void }> = ({ label, value, tone, sub, onPress }) => (
  <Card onPress={onPress} style={styles.tile}>
    <AppText variant="caps" tone="muted" numberOfLines={1}>{label}</AppText>
    <AppText variant="title" num tone={tone} style={{ fontSize: rs(24), lineHeight: rs(30) }}>{value}</AppText>
    {sub ? <AppText variant="caption" tone="muted">{sub}</AppText> : null}
  </Card>
);

const styles = StyleSheet.create({
  strip: { flexDirection: 'row' },
  cell: { flex: 1, paddingHorizontal: rs(14), paddingVertical: rs(12), gap: rs(4) },
  tile: { flex: 1, gap: rs(4), minHeight: rs(84) },
});

export default StatStrip;
