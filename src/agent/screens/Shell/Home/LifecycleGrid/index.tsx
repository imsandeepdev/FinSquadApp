import React from 'react';
import { View } from 'react-native';
import { AppText, PressableScale } from '../../../../../common/components';
import { useTheme } from '../../../../../common/utils/provider/themeProvider';
import { STAGES } from '../../../const';
import { getStyles } from './styles';

interface Props {
  /** Open items per stage number. */
  counts: Record<number, number>;
  onSelect: (step: number) => void;
}

/** The 10 loan stages in one card: total in progress, a bar with one piece per stage (wider = more waiting), then a 5 x 2 grid of number, count and label. */
const LifecycleGrid: React.FC<Props> = ({ counts, onSelect }) => {
  const { theme: { themeColor } } = useTheme();
  const styles = getStyles(themeColor);
  const total = STAGES.reduce((sum, s) => sum + (counts[s.step] ?? 0), 0);
  return (
    <View style={styles.card}>
      <View style={styles.head}>
        <AppText variant="title" bold num>{total}</AppText>
        <AppText variant="xs" tone="muted" style={styles.flex}>{total === 1 ? 'customer in progress' : 'customers in progress'}</AppText>
      </View>
      <View style={styles.bar}>
        {STAGES.map(s => (
          <View key={s.step} style={[styles.piece, counts[s.step] ? { flexGrow: counts[s.step], backgroundColor: themeColor.appColor } : null]} />
        ))}
      </View>
      <View style={styles.grid}>
        {STAGES.map(s => {
          const n = counts[s.step] ?? 0;
          return (
            <View key={s.step} style={styles.item}>
              <PressableScale
                style={[styles.cell, n ? styles.cellOn : null]}
                accessibilityRole="button"
                accessibilityLabel={`Stage ${s.step}, ${s.title}${n ? `, ${n} open` : ''}`}
                onPress={() => onSelect(s.step)}>
                <View style={[styles.dot, n ? styles.dotOn : null]}>
                  <AppText variant="caption" bold num style={[styles.dotText, n ? styles.dotTextOn : null]}>{s.step}</AppText>
                </View>
                <AppText variant="h2" bold num style={n ? null : styles.zero}>{n}</AppText>
                <AppText variant="caption" numberOfLines={1} style={styles.label}>{s.label}</AppText>
              </PressableScale>
            </View>
          );
        })}
      </View>
    </View>
  );
};

export default LifecycleGrid;
