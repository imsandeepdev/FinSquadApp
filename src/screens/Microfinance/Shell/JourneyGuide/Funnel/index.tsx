import React from 'react';
import { View } from 'react-native';
import { AppText, Reveal } from '../../../../../components';
import { useTheme } from '../../../../../utils/provider/themeProvider';
import { FUNNEL } from '../const';
import { BAR_MAX, BAR_MIN, getStyles } from './styles';

/** 10 slim bars, one per stage, as tall as the open work waiting there. Sits on the ink card. */
const Funnel: React.FC = () => {
  const { theme: { themeColor } } = useTheme();
  const styles = getStyles(themeColor);
  const max = Math.max(...FUNNEL.map(f => f.count));
  return (
    <View style={styles.row} accessibilityLabel="Open items per stage">
      {FUNNEL.map((f, i) => (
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
