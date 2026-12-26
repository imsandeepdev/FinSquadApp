import React from 'react';
import { View } from 'react-native';
import AppIcon, { IconName } from '../AppIcon';
import AppText from '../AppText';
import { useTheme } from '../../utils/provider/themeProvider';
import { getStyles } from './styles';

interface Props {
  /** Small crimson CAPS line above the title ("Microfinance (JLG)", the branch, today's date). */
  eyebrow: string;
  title: string;
  /** The tab's own icon, in a small soft-crimson tile left of the title. */
  icon?: IconName;
  /** Action at the right edge, e.g. a "New" button. */
  right?: React.ReactNode;
}

/** Compact header of a bottom-tab root: icon tile, eyebrow + title, action, in one row. Pass it as ScreenLayout `header`. */
const TabHeader: React.FC<Props> = ({ eyebrow, title, icon, right }) => {
  const { theme: { themeColor: c } } = useTheme();
  const s = getStyles(c);
  return (
    <View style={s.row}>
      {icon ? (
        <View style={s.tile}>
          <AppIcon name={icon} size={20} color={c.appColor} strokeWidth={2} />
        </View>
      ) : null}
      <View style={s.left}>
        <AppText variant="caps" numberOfLines={1} style={s.eyebrow}>{eyebrow}</AppText>
        <AppText variant="h" numberOfLines={1} style={s.title}>{title}</AppText>
      </View>
      {right}
    </View>
  );
};

export default TabHeader;
