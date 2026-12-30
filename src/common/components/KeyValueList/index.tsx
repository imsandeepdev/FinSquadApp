import React from 'react';
import { View, StyleSheet } from 'react-native';
import AppText, { TextTone } from '../AppText';
import { responsiveSize as rs } from '../../res';
import { useTheme } from '../../utils/provider/themeProvider';

export interface KeyValueItem {
  label: string;
  value: React.ReactNode;
  tone?: TextTone;
  bold?: boolean;
  /** Previous value shown struck-through next to the new one (revised KFS). */
  was?: string;
  /** Highlight the value as changed. */
  changed?: boolean;
}

interface Props {
  items: KeyValueItem[];
  /** Hairline between rows. */
  divided?: boolean;
}

/** CAPS label on the left, value right-aligned (tabular figures). */
const KeyValueList: React.FC<Props> = ({ items, divided }) => {
  const { theme: { themeColor } } = useTheme();
  return (
    <View style={styles.list}>
      {items.map((it, i) => (
        <View
          key={`${it.label}-${i}`}
          style={[styles.row, divided && i > 0 && { borderTopWidth: 1, borderTopColor: themeColor.borderSubtle, paddingTop: rs(9) }]}>
          <AppText variant="caps" tone="muted" style={styles.label}>{it.label}</AppText>
          <View style={styles.valueWrap}>
            {typeof it.value === 'string' || typeof it.value === 'number' ? (
              <AppText
                variant="sm"
                num
                tone={it.tone}
                style={[styles.value, it.bold && { fontWeight: '700' }, it.changed && { backgroundColor: themeColor.tone.warning.bg, paddingHorizontal: rs(6), borderRadius: rs(4) }]}>
                {it.value}
              </AppText>
            ) : (
              it.value
            )}
            {it.was ? (
              <AppText variant="sm" tone="subtle" num style={styles.was}>{it.was}</AppText>
            ) : null}
          </View>
        </View>
      ))}
    </View>
  );
};

const styles = StyleSheet.create({
  list: { gap: rs(9) },
  row: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: rs(12) },
  label: { fontSize: rs(12), letterSpacing: 0.9 },
  valueWrap: { flex: 1, flexDirection: 'row', justifyContent: 'flex-end', alignItems: 'baseline', gap: rs(8), flexWrap: 'wrap' },
  value: { fontWeight: '500', textAlign: 'right' },
  was: { textDecorationLine: 'line-through' },
});

export default KeyValueList;
