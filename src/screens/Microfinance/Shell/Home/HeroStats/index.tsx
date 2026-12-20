import React from 'react';
import { View } from 'react-native';
import { AnimatedNumber, AppIcon, AppText, PressableScale } from '../../../../../components';
import { DarkTheme } from '../../../../../res/colors/DarkTheme';
import { useTheme } from '../../../../../utils/provider/themeProvider';
import { HeroStat } from '../view';
import { getStyles } from './styles';

interface Props {
  items: HeroStat[];
  onPress: (index: number) => void;
}

// Graphite in both themes, so the icon tints are always the dark-theme ones.
const TONE = DarkTheme.themeColor.tone;

/** Four small work-queue tiles on graphite, two a row: tinted icon, count, label. They scroll away under the greeting. */
const HeroStats: React.FC<Props> = ({ items, onPress }) => {
  const { theme: { themeColor } } = useTheme();
  const styles = getStyles(themeColor);
  return (
    <View style={styles.grid}>
      {items.map((s, i) => (
        // PressableScale styles its inner view, so the column width sits on a wrapper.
        <View key={s.label} style={styles.cell}>
          <PressableScale
            onPress={() => onPress(i)}
            accessibilityRole="button"
            accessibilityLabel={`${s.label}: ${s.value ?? 'not known'}`}
            style={styles.tile}>
            <View style={styles.top}>
              <View style={[styles.icon, { backgroundColor: TONE[s.tone].bg }]}>
                <AppIcon name={s.icon} size={16} color={TONE[s.tone].fg} />
              </View>
              {s.value === null ? <AppText num style={styles.value}>–</AppText> : <AnimatedNumber num value={s.value} format={n => `${Math.round(n)}${s.more ? '+' : ''}`} style={styles.value} />}
            </View>
            <AppText variant="caption" numberOfLines={1} adjustsFontSizeToFit style={styles.label}>{s.label}</AppText>
          </PressableScale>
        </View>
      ))}
    </View>
  );
};

export default HeroStats;
