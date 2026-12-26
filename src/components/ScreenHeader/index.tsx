import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import AppText from '../AppText';
import AppIcon, { IconName } from '../AppIcon';
import { useTheme } from '../../utils/provider/themeProvider';
import { responsiveSize as rs } from '../../res';

export interface HeaderAction {
  icon: IconName;
  onPress?: () => void;
  /** Small crimson dot (unread, pending). */
  dot?: boolean;
}

export interface ScreenHeaderProps {
  title: string;
  subtitle?: string;
  onBack?: () => void;
  /** Hide the back chevron (tab roots). */
  hideBack?: boolean;
  /** Close (X) instead of back chevron, for full-screen modals. */
  closeIcon?: boolean;
  right?: HeaderAction[];
}

/** Compact light app bar: round back button, bold title + one-line muted subtitle, round icon buttons. */
const ScreenHeader: React.FC<ScreenHeaderProps> = ({ title, subtitle, onBack, hideBack, closeIcon, right }) => {
  const { theme: { themeColor: c } } = useTheme();
  const round = [styles.round, { backgroundColor: c.cardColor, borderColor: c.borderColor }];
  return (
    <View style={styles.bar}>
      {hideBack ? null : (
        <Pressable onPress={onBack} hitSlop={8} style={styles.btn} accessibilityRole="button" accessibilityLabel={closeIcon ? 'Close' : 'Back'}>
          <View style={round}>
            <AppIcon name={closeIcon ? 'x' : 'chevLeft'} size={20} />
          </View>
        </Pressable>
      )}
      <View style={[styles.titleWrap, hideBack && styles.titleAlone]}>
        <AppText variant="h" numberOfLines={1}>{title}</AppText>
        {subtitle ? <AppText variant="caption" tone="muted" numberOfLines={1}>{subtitle}</AppText> : null}
      </View>
      {right?.map((a, i) => (
        <Pressable key={i} onPress={a.onPress} hitSlop={8} style={styles.btn} accessibilityRole="button">
          <View style={round}>
            <AppIcon name={a.icon} size={18} />
          </View>
          {a.dot ? <View style={[styles.dot, { backgroundColor: c.appColor, borderColor: c.cardColor }]} /> : null}
        </Pressable>
      ))}
    </View>
  );
};

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', alignItems: 'center', minHeight: rs(52), paddingHorizontal: rs(8), gap: rs(2) },
  // 44 px to touch, 36 px drawn.
  btn: { width: rs(44), height: rs(44), alignItems: 'center', justifyContent: 'center' },
  round: { width: rs(36), height: rs(36), borderRadius: rs(18), borderWidth: StyleSheet.hairlineWidth, alignItems: 'center', justifyContent: 'center' },
  titleWrap: { flex: 1, paddingHorizontal: rs(4) },
  titleAlone: { paddingLeft: rs(8) },
  dot: { position: 'absolute', top: rs(6), right: rs(6), width: rs(9), height: rs(9), borderRadius: rs(5), borderWidth: 1.5 },
});

export default ScreenHeader;
