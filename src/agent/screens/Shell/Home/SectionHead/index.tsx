import React from 'react';
import { Pressable, View } from 'react-native';
import { AppIcon, AppText } from '../../../../../common/components';
import { useTheme } from '../../../../../common/utils/provider/themeProvider';
import { getStyles } from './styles';

interface Props {
  title: string;
  /** Text on the right: a crimson link when `onRight` is given, muted meta otherwise. */
  right?: string;
  onRight?: () => void;
}

/** Section title: a short crimson bar and a bold title, with an optional "See all" link. */
const SectionHead: React.FC<Props> = ({ title, right, onRight }) => {
  const { theme: { themeColor } } = useTheme();
  const styles = getStyles(themeColor);
  return (
    <View style={styles.row}>
      <View style={styles.title}>
        <View style={styles.bar} />
        <AppText variant="h2" bold numberOfLines={1}>{title}</AppText>
      </View>
      {right && onRight ? (
        <Pressable style={styles.link} hitSlop={{ top: 12, bottom: 12, left: 12, right: 8 }} accessibilityRole="button" accessibilityLabel={`${title}: ${right}`} onPress={onRight}>
          <AppText variant="xs" bold style={styles.linkText}>{right}</AppText>
          <AppIcon name="chevRight" size={14} color={themeColor.appColor} />
        </Pressable>
      ) : right ? (
        <AppText variant="xs" tone="muted">{right}</AppText>
      ) : null}
    </View>
  );
};

export default SectionHead;
