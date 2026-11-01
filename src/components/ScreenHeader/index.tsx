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

/** Light app bar: back, bold title + muted subtitle, right icon buttons. */
const ScreenHeader: React.FC<ScreenHeaderProps> = ({ title, subtitle, onBack, hideBack, closeIcon, right }) => {
  const { theme: { themeColor: c } } = useTheme();
  return (
    <View style={styles.bar}>
      {hideBack ? (
        <View style={{ width: rs(12) }} />
      ) : (
        <Pressable onPress={onBack} hitSlop={8} style={styles.btn}>
          <AppIcon name={closeIcon ? 'x' : 'chevLeft'} size={24} />
        </Pressable>
      )}
      <View style={styles.titleWrap}>
        <AppText variant="h" numberOfLines={1}>{title}</AppText>
        {subtitle ? <AppText variant="sm" tone="muted" numberOfLines={1}>{subtitle}</AppText> : null}
      </View>
      {right?.map((a, i) => (
        <Pressable key={i} onPress={a.onPress} hitSlop={8} style={styles.btn}>
          <AppIcon name={a.icon} size={22} />
          {a.dot ? <View style={[styles.dot, { backgroundColor: c.appColor, borderColor: c.background }]} /> : null}
        </Pressable>
      ))}
    </View>
  );
};

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', alignItems: 'center', minHeight: rs(56), paddingRight: rs(8), paddingLeft: rs(4) },
  btn: { width: rs(44), height: rs(44), alignItems: 'center', justifyContent: 'center' },
  titleWrap: { flex: 1, paddingHorizontal: rs(4) },
  dot: { position: 'absolute', top: rs(10), right: rs(10), width: rs(9), height: rs(9), borderRadius: rs(5), borderWidth: 1.5 },
});

export default ScreenHeader;
