import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import AppText from '../AppText';
import AppIcon, { IconName } from '../AppIcon';
import { useTheme } from '../../utils/provider/themeProvider';
import { ToneName } from '../../res/colors/theme.types';
import { responsiveSize as rs } from '../../res';

interface Props {
  tone?: ToneName;
  icon?: IconName;
  title?: string;
  description?: string;
  /** Underlined action under the text ("Edit Pooja"). */
  action?: { label: string; onPress: () => void };
  /** Small X in the top right corner: the card can be put away. */
  onClose?: () => void;
  children?: React.ReactNode;
}

/** Tinted info / warning / error card with an icon tile (rules, blocks, hints). */
const Callout: React.FC<Props> = ({ tone = 'neutral', icon = 'info', title, description, action, onClose, children }) => {
  const { theme: { themeColor: c } } = useTheme();
  const t = c.tone[tone];
  return (
    <View style={[styles.box, { backgroundColor: t.bg, borderColor: t.border }]}>
      <View style={[styles.icon, { backgroundColor: c.cardColor }]}>
        <AppIcon name={icon} size={18} color={t.fg} />
      </View>
      <View style={{ flex: 1, gap: rs(2) }}>
        {title ? <AppText variant="sm" bold>{title}</AppText> : null}
        {description ? <AppText variant="xs" style={{ color: c.primaryLightText }}>{description}</AppText> : null}
        {children}
        {action ? (
          <Pressable onPress={action.onPress} style={{ marginTop: rs(4) }}>
            <AppText variant="sm" bold style={{ textDecorationLine: 'underline' }}>{action.label}</AppText>
          </Pressable>
        ) : null}
      </View>
      {onClose ? (
        <Pressable onPress={onClose} hitSlop={12} accessibilityRole="button" accessibilityLabel="Close this message">
          <AppIcon name="x" size={16} color={c.textMuted} />
        </Pressable>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  box: { flexDirection: 'row', gap: rs(12), alignItems: 'flex-start', padding: rs(12), borderRadius: rs(12), borderWidth: 1 },
  icon: { width: rs(32), height: rs(32), borderRadius: rs(8), alignItems: 'center', justifyContent: 'center' },
});

export default Callout;
