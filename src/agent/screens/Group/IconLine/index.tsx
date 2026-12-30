import React from 'react';
import { Pressable, View } from 'react-native';
import { AppIcon, AppText, IconName } from '../../../../common/components';
import { useTheme } from '../../../../common/utils/provider/themeProvider';
import { styles as s } from './styles';

interface Props {
  label: string;
  icon?: IconName;
  tone?: 'success' | 'warning' | 'muted';
  /** A line that can be fixed: tap to go to the fix (shows a chevron). */
  onPress?: () => void;
}

/** One line of a checklist: coloured icon + text (a green tick by default). */
const IconLine: React.FC<Props> = ({ label, icon = 'check', tone = 'success', onPress }) => {
  const { theme: { themeColor } } = useTheme();
  const color = tone === 'muted' ? themeColor.textMuted : themeColor.tone[tone].fg;
  const line = (
    <>
      <View style={s.icon}>
        <AppIcon name={icon} size={18} color={color} strokeWidth={2} />
      </View>
      <AppText variant="sm" style={s.text}>{label}</AppText>
      {onPress ? <AppIcon name="chevRight" size={16} color={themeColor.textSubtle} /> : null}
    </>
  );
  return onPress ? (
    <Pressable style={s.row} onPress={onPress} accessibilityRole="button">{line}</Pressable>
  ) : (
    <View style={s.row}>{line}</View>
  );
};

export default IconLine;
