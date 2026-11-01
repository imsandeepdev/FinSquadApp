import React from 'react';
import { Pressable, View } from 'react-native';
import { AppIcon, AppText, Eyebrow } from '../../../../../components';
import { useTheme } from '../../../../../utils/provider/themeProvider';
import { styles } from './styles';

interface Props {
  title: string;
  /** Muted text on the right: a link when `onRight` is given, plain meta otherwise. */
  right?: string;
  onRight?: () => void;
}

/** Eyebrow title with an optional "See all" style link. */
const SectionHead: React.FC<Props> = ({ title, right, onRight }) => {
  const { theme: { themeColor } } = useTheme();
  return (
    <View style={styles.row}>
      <Eyebrow>{title}</Eyebrow>
      {right && onRight ? (
        <Pressable style={styles.link} hitSlop={{ top: 12, bottom: 12, left: 12, right: 8 }} accessibilityRole="button" accessibilityLabel={`${title}: ${right}`} onPress={onRight}>
          <AppText variant="xs" tone="muted">{right}</AppText>
          <AppIcon name="chevRight" size={14} color={themeColor.textMuted} />
        </Pressable>
      ) : right ? (
        <AppText variant="xs" tone="muted">{right}</AppText>
      ) : null}
    </View>
  );
};

export default SectionHead;
