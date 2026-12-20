import React from 'react';
import { View } from 'react-native';
import { AnimatedNumber, AppIcon, AppText, IconName, PressableScale } from '../../../../../components';
import { DarkTheme } from '../../../../../res/colors/DarkTheme';
import { ToneName } from '../../../../../res/colors/theme.types';
import { useTheme } from '../../../../../utils/provider/themeProvider';
import { getStyles } from './styles';

interface Stat {
  label: string;
  value: number;
  icon: IconName;
  tone: ToneName;
}

interface Props {
  items: Stat[];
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
            accessibilityLabel={`${s.label}: ${s.value}`}
            style={styles.tile}>
            <View style={styles.top}>
              <View style={[styles.icon, { backgroundColor: TONE[s.tone].bg }]}>
                <AppIcon name={s.icon} size={16} color={TONE[s.tone].fg} />
              </View>
              <AnimatedNumber num value={s.value} style={styles.value} />
            </View>
            <AppText variant="caption" numberOfLines={1} adjustsFontSizeToFit style={styles.label}>{s.label}</AppText>
          </PressableScale>
        </View>
      ))}
    </View>
  );
};

export default HeroStats;
