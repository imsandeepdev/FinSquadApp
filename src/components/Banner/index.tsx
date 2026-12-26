import React from 'react';
import { Pressable, StyleSheet } from 'react-native';
import AppText from '../AppText';
import AppIcon, { IconName } from '../AppIcon';
import { useTheme } from '../../utils/provider/themeProvider';
import { responsiveSize as rs } from '../../res';

interface Props {
  /** 'offline' = graphite bar; others use the tone colours. */
  kind?: 'offline' | 'warning' | 'info' | 'review';
  icon?: IconName;
  text: string;
  right?: string;
  onPress?: () => void;
}

/** Full-width strip under the header ("Offline mode · 14 records will sync"). */
const Banner: React.FC<Props> = ({ kind = 'info', icon, text, right, onPress }) => {
  const { theme: { themeColor: c } } = useTheme();
  const look =
    kind === 'offline'
      ? { bg: c.ink, fg: c.white, border: c.ink }
      : { bg: c.tone[kind].bg, fg: c.tone[kind].fg, border: c.tone[kind].border };
  return (
    <Pressable disabled={!onPress} onPress={onPress} style={[styles.bar, { backgroundColor: look.bg, borderBottomColor: look.border }]}>
      <AppIcon name={icon ?? (kind === 'offline' ? 'wifiOff' : 'info')} size={17} color={look.fg} />
      <AppText variant="xs" bold style={{ color: look.fg, flex: 1 }}>{text}</AppText>
      {right ? <AppText variant="xs" bold style={{ color: look.fg }}>{right}</AppText> : null}
      {onPress ? <AppIcon name="chevRight" size={16} color={look.fg} /> : null}
    </Pressable>
  );
};

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', alignItems: 'center', gap: rs(10), paddingHorizontal: rs(16), paddingVertical: rs(10), borderBottomWidth: 1 },
});

export default Banner;
