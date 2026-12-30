import React from 'react';
import { View } from 'react-native';
import AppText from '../AppText';
import AppIcon, { IconName } from '../AppIcon';
import { useTheme } from '../../utils/provider/themeProvider';
import { ToneName } from '../../res/colors/theme.types';
import { sizes, styles } from './styles';

export interface StatusChipProps {
  label: string;
  tone?: ToneName;
  /** No icon = a small status dot. */
  icon?: IconName;
  size?: 'sm' | 'md' | 'lg';
  /** Dashed outline = "not real yet" (draft, pending sync, skipped). */
  dashed?: boolean;
  /** Filled = terminal good state (disbursed, active loan). */
  solid?: boolean;
  /** Keep the label's own case: dates, times, measures never go in CAPS. */
  keepCase?: boolean;
}

/** Status pill: tone colours + glyph + CAPS label (never colour alone). */
const StatusChip: React.FC<StatusChipProps> = ({
  label,
  tone = 'neutral',
  icon,
  size = 'md',
  dashed,
  solid,
  keepCase,
}) => {
  const { theme: { themeColor } } = useTheme();
  const t = themeColor.tone[tone];
  const sz = sizes[size];
  const fg = solid ? themeColor.white : t.fg;
  return (
    <View
      style={[
        styles.chip,
        { height: sz.h, paddingHorizontal: sz.padH, backgroundColor: solid ? t.solid : t.bg, borderColor: solid ? t.solid : t.border },
        dashed && styles.dashed,
      ]}>
      {icon ? <AppIcon name={icon} size={sz.icon} color={fg} strokeWidth={2.1} /> : <View style={[styles.dot, { backgroundColor: solid ? themeColor.white : t.solid }]} />}
      <AppText
        variant="caps"
        style={{ color: fg, fontSize: sz.font, letterSpacing: keepCase ? 0 : 0.8, textTransform: keepCase ? 'none' : 'uppercase' }}>
        {label}
      </AppText>
    </View>
  );
};

export default StatusChip;
