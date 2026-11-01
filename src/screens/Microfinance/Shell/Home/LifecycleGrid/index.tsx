import React from 'react';
import { View } from 'react-native';
import { AppIcon, AppText, PressableScale, Reveal } from '../../../../../components';
import { useTheme } from '../../../../../utils/provider/themeProvider';
import { STAGES } from '../../../const';
import { getStyles } from './styles';

interface Props {
  /** Open items per stage number (badge on the icon). */
  counts: Record<number, number>;
  onSelect: (step: number) => void;
}

/** The 10 loan stages as a 5 x 2 icon grid: number, icon, label, optional count badge. */
const LifecycleGrid: React.FC<Props> = ({ counts, onSelect }) => {
  const { theme: { themeColor } } = useTheme();
  const styles = getStyles(themeColor);
  return (
    <View style={styles.grid}>
      {STAGES.map((s, i) => (
        <Reveal key={s.step} index={i} style={styles.item}>
          <PressableScale
            style={styles.cell}
            accessibilityRole="button"
            accessibilityLabel={`Stage ${s.step}, ${s.title}${counts[s.step] ? `, ${counts[s.step]} open` : ''}`}
            onPress={() => onSelect(s.step)}>
            <View style={styles.tile}>
              <AppText variant="caption" tone="muted" num style={styles.step}>{String(s.step).padStart(2, '0')}</AppText>
              <AppIcon name={s.icon} size={22} color={themeColor.primaryLightText} />
              {counts[s.step] ? (
                <View style={styles.badge}>
                  <AppText variant="caption" bold num style={styles.badgeText}>{counts[s.step]}</AppText>
                </View>
              ) : null}
            </View>
            <AppText variant="caption" numberOfLines={1} style={styles.label}>{s.label}</AppText>
          </PressableScale>
        </Reveal>
      ))}
    </View>
  );
};

export default LifecycleGrid;
