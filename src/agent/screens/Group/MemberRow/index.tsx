import React from 'react';
import { Pressable, View } from 'react-native';
import { Avatar, AppText } from '../../../../common/components';
import { useTheme } from '../../../../common/utils/provider/themeProvider';
import { getStyles } from './styles';

interface Props {
  name: string;
  /** Text, or a node when part of the line needs its own style. */
  subtitle?: React.ReactNode;
  /** Chip or button at the right edge. */
  right?: React.ReactNode;
  divider?: boolean;
  onPress?: () => void;
}

/** Compact avatar + name + subtitle + right slot row used by the stage-4 member lists. */
const MemberRow: React.FC<Props> = ({ name, subtitle, right, divider, onPress }) => {
  const { theme: { themeColor } } = useTheme();
  const s = getStyles(themeColor);
  return (
    <Pressable disabled={!onPress} onPress={onPress} style={[s.row, divider && s.divider]}>
      <Avatar name={name} size={36} />
      <View style={s.text}>
        <AppText variant="sm" bold numberOfLines={1}>{name}</AppText>
        {typeof subtitle === 'string' ? <AppText variant="xs" tone="muted">{subtitle}</AppText> : subtitle}
      </View>
      {right}
    </Pressable>
  );
};

export default MemberRow;
