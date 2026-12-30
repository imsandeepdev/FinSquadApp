import React from 'react';
import { StyleSheet, View } from 'react-native';
import { AppText, MeterBar, StatusChip } from '../../../../../common/components';
import { responsiveSize as rs } from '../../../../../common/res';

interface Props {
  label: string;
  value: string;
  /** Under the bar, left: what the value is made of. */
  caption: string;
  percent: number;
  capPercent: number;
  /** "cap ₹3,00,000": sits in the header under the chip, never over the caption. */
  capLabel: string;
  ok: boolean;
}

/** Value vs a limit: header (label, big value, Within / Over cap chip + cap), bar with cap marker, caption. */
const CapMeter: React.FC<Props> = ({ label, value, caption, percent, capPercent, capLabel, ok }) => (
  <View style={styles.box}>
    <View style={styles.head}>
      <View style={styles.headLeft}>
        <AppText variant="caps" tone="muted">{label}</AppText>
        <AppText variant="title" num tone={ok ? 'success' : 'danger'} style={styles.value}>{value}</AppText>
      </View>
      <View style={styles.headRight}>
        <StatusChip label={ok ? 'Within cap' : 'Over cap'} tone={ok ? 'success' : 'danger'} icon={ok ? 'check' : 'xCircle'} />
        <AppText variant="caption" tone="muted" bold num>{capLabel}</AppText>
      </View>
    </View>
    <MeterBar percent={percent} capPercent={capPercent} tone={ok ? 'success' : 'danger'} height={10} />
    <AppText variant="xs" tone="muted" num>{caption}</AppText>
  </View>
);

const styles = StyleSheet.create({
  box: { gap: rs(2) },
  head: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: rs(8) },
  headLeft: { flex: 1, flexDirection: 'row', flexWrap: 'wrap', alignItems: 'baseline', columnGap: rs(8) },
  headRight: { alignItems: 'flex-end', gap: rs(2) },
  value: { fontSize: rs(24), lineHeight: rs(30) },
});

export default CapMeter;
