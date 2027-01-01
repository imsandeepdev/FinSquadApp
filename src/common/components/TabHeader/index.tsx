import React from 'react';
import { Pressable, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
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
  // The same screen is a tab for the agent and is opened over the others from the staff's menu: there it needs a way back.
  const navigation = useNavigation();
  const pushed = navigation.getState()?.type === 'stack' && navigation.canGoBack();
  return (
    <View style={s.row}>
      {pushed ? (
        <Pressable style={s.tile} hitSlop={8} accessibilityRole="button" accessibilityLabel="Back" onPress={() => navigation.goBack()}>
          <AppIcon name="chevLeft" size={20} color={c.appColor} strokeWidth={2} />
        </Pressable>
      ) : icon ? (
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
