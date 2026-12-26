import React from 'react';
import { View } from 'react-native';
import AppText from '../AppText';
import { useTheme } from '../../utils/provider/themeProvider';
import { initialsOf } from '../../utils/format';
import { responsiveSize as rs } from '../../res';

interface Props {
  names: string[];
  max?: number;
  size?: number;
}

/** Overlapping initials: members of a group / center at a glance ("+3"). */
const AvatarStack: React.FC<Props> = ({ names, max = 4, size = 28 }) => {
  const { theme: { themeColor: c } } = useTheme();
  const px = rs(size);
  const shown = names.slice(0, max);
  const extra = names.length - shown.length;
  const bubble = (key: string, label: string, i: number, muted?: boolean) => (
    <View
      key={key}
      style={{
        width: px,
        height: px,
        borderRadius: px / 2,
        marginLeft: i === 0 ? 0 : -px * 0.3,
        backgroundColor: muted ? c.ink : c.surface3,
        borderWidth: 2,
        borderColor: c.cardColor,
        alignItems: 'center',
        justifyContent: 'center',
      }}>
      <AppText variant="caption" bold style={{ fontSize: px * 0.36, color: muted ? c.white : c.primaryLightText }}>{label}</AppText>
    </View>
  );
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
      {shown.map((n, i) => bubble(n, initialsOf(n), i))}
      {extra > 0 ? bubble('more', `+${extra}`, shown.length, true) : null}
    </View>
  );
};

export default AvatarStack;
