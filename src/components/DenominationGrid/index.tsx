import React from 'react';
import { StyleSheet, TextInput, View } from 'react-native';
import AppText from '../AppText';
import { useTheme } from '../../utils/provider/themeProvider';
import { responsiveSize as rs } from '../../res';

export const DENOMINATIONS = ['500', '200', '100', '50', '20', '10', 'coins'] as const;
export type DenominationCounts = Partial<Record<(typeof DENOMINATIONS)[number], string>>;

/** Rupee total of the counted notes (coins = a rupee amount, not a count). */
export const denominationTotal = (counts: DenominationCounts): number =>
  DENOMINATIONS.reduce((sum, d) => {
    const n = Number(counts[d] || 0);
    return sum + (d === 'coins' ? n : n * Number(d));
  }, 0);

interface Props {
  counts: DenominationCounts;
  onChange: (next: DenominationCounts) => void;
}

/** ₹500 × [ 2 ] ... grid for counting cash (collect sheet, close meeting). */
const DenominationGrid: React.FC<Props> = ({ counts, onChange }) => {
  const { theme: { themeColor: c } } = useTheme();
  return (
    <View style={styles.grid}>
      {DENOMINATIONS.map(d => (
        <View key={d} style={[styles.cell, { borderColor: c.borderInput, backgroundColor: c.cardColor }]}>
          <AppText variant="caption" tone="muted" num>{d === 'coins' ? 'Coins ₹' : `₹${d} ×`}</AppText>
          <TextInput
            value={counts[d] ?? ''}
            onChangeText={t => onChange({ ...counts, [d]: t.replace(/\D/g, '') })}
            placeholder="0"
            placeholderTextColor={c.textSubtle}
            keyboardType="number-pad"
            style={[styles.input, { color: c.primaryText }]}
          />
        </View>
      ))}
    </View>
  );
};

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: rs(8) },
  cell: { width: '23%', flexGrow: 1, borderWidth: 1, borderRadius: rs(10), paddingHorizontal: rs(10), paddingTop: rs(6), paddingBottom: rs(2) },
  input: { fontSize: rs(20), fontWeight: '700', paddingVertical: rs(2), fontVariant: ['tabular-nums'] },
});

export default DenominationGrid;
