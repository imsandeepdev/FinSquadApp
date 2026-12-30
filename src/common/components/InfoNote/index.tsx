import React from 'react';
import { StyleSheet, View } from 'react-native';
import AppText from '../AppText';
import AppIcon, { IconName } from '../AppIcon';
import { useTheme } from '../../utils/provider/themeProvider';
import { ToneName } from '../../res/colors/theme.types';
import { responsiveSize as rs } from '../../res';

interface Props {
  children: string;
  icon?: IconName;
  /** Tints the icon (success tick, danger cross); default is muted. */
  tone?: ToneName;
  center?: boolean;
}

/** One muted line with a small leading icon: hints under a card or a form. */
const InfoNote: React.FC<Props> = ({ children, icon = 'info', tone, center }) => {
  const { theme: { themeColor: c } } = useTheme();
  return (
    <View style={[styles.row, center && { justifyContent: 'center' }]}>
      <AppIcon name={icon} size={16} color={tone ? c.tone[tone].fg : c.textMuted} />
      <AppText variant="xs" tone="muted" style={{ flexShrink: 1 }}>{children}</AppText>
    </View>
  );
};

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'flex-start', gap: rs(6) },
});

export default InfoNote;
