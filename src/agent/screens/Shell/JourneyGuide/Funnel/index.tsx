import React from 'react';
import { View } from 'react-native';
import { AppText, Reveal } from '../../../../../common/components';
import { useTheme } from '../../../../../common/utils/provider/themeProvider';
import { STAGES } from '../../../const';
import { BAR_MAX, BAR_MIN, getStyles } from './styles';

/** 10 slim bars, one per stage, as tall as the open work waiting there. Sits on the ink card. */
const Funnel: React.FC<{ counts: Record<number, number> }> = ({ counts }) => {
  const { theme: { themeColor } } = useTheme();
  const styles = getStyles(themeColor);
  const bars = STAGES.map(s => ({ step: s.step, count: counts[s.step] ?? 0 }));
  const max = Math.max(...bars.map(f => f.count), 1);
  return (
    <View style={styles.row} accessibilityLabel="Open items per stage">
      {bars.map((f, i) => (
        <Reveal key={f.step} index={i} distance={8} style={styles.col}>
          <AppText variant="caption" num style={styles.count}>{f.count || ' '}</AppText>
          <View style={styles.bars}>
            <View style={[styles.bar, f.count ? styles.barOn : styles.barOff, { height: BAR_MIN + (f.count / max) * (BAR_MAX - BAR_MIN) }]} />
          </View>
          <AppText variant="caption" num style={styles.step}>{String(f.step).padStart(2, '0')}</AppText>
        </Reveal>
      ))}
    </View>
  );
};

export default Funnel;
