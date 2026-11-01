import React, { useEffect, useRef } from 'react';
import { Animated, Modal, Pressable, StyleSheet, View } from 'react-native';
import AppText from '../AppText';
import AppIcon, { IconName } from '../AppIcon';
import { AppButton } from '../AppButton';
import { useTheme } from '../../utils/provider/themeProvider';
import { motionEnabled, spring, timing } from '../../utils/motion';
import { responsiveSize as rs } from '../../res';

export interface ConfirmOptions {
  title: string;
  message?: string;
  /** Right (action) button, e.g. "Discard", "Log out". */
  confirmLabel?: string;
  /** Left (safe) button, e.g. "Keep editing". */
  cancelLabel?: string;
  /** danger = vermilion confirm button + warning icon (destructive actions). */
  tone?: 'default' | 'danger';
  icon?: IconName;
}

interface Props extends ConfirmOptions {
  visible: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

/**
 * Centered confirmation card (replaces the system Alert): icon tile, title, one sentence,
 * a safe button on the left and the action on the right. Backdrop tap and Android back = cancel.
 */
const ConfirmDialog: React.FC<Props> = ({
  visible,
  title,
  message,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  tone = 'default',
  icon,
  onConfirm,
  onCancel,
}) => {
  const { theme: { themeColor: c } } = useTheme();
  const fade = useRef(new Animated.Value(motionEnabled() ? 0 : 1)).current;
  const pop = useRef(new Animated.Value(motionEnabled() ? 0.9 : 1)).current;

  useEffect(() => {
    if (visible) {
      fade.setValue(motionEnabled() ? 0 : 1);
      pop.setValue(motionEnabled() ? 0.9 : 1);
      timing(fade, 1, { duration: 160 }).start();
      spring(pop, 1).start();
    }
  }, [visible, fade, pop]);

  const danger = tone === 'danger';
  const glyph: IconName = icon ?? (danger ? 'alert' : 'help');
  const t = danger ? c.tone.danger : c.tone.info;

  return (
    <Modal visible={visible} transparent animationType="none" onRequestClose={onCancel} statusBarTranslucent>
      <View style={styles.wrap}>
        <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: c.overlay, opacity: fade }]} />
        <Pressable style={StyleSheet.absoluteFill} onPress={onCancel} accessibilityLabel="Close dialog" />
        <Animated.View
          accessibilityViewIsModal
          style={[styles.card, { backgroundColor: c.cardColor, borderColor: c.borderColor, opacity: fade, transform: [{ scale: pop }] }]}>
          <View style={[styles.icon, { backgroundColor: t.bg, borderColor: t.border }]}>
            <AppIcon name={glyph} size={26} color={t.fg} />
          </View>
          <AppText variant="h" align="center">{title}</AppText>
          {message ? <AppText variant="sm" tone="muted" align="center">{message}</AppText> : null}
          <View style={styles.buttons}>
            <AppButton variant="secondary" title={cancelLabel} onPress={onCancel} containerStyle={styles.flex} />
            <AppButton variant={danger ? 'dangerSolid' : 'primary'} title={confirmLabel} onPress={onConfirm} containerStyle={styles.flex} />
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  wrap: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: rs(24) },
  card: { width: '100%', maxWidth: rs(380), borderRadius: rs(20), borderWidth: 1, paddingHorizontal: rs(20), paddingTop: rs(22), paddingBottom: rs(18), alignItems: 'center', gap: rs(8), shadowColor: '#000', shadowOpacity: 0.25, shadowRadius: 24, shadowOffset: { width: 0, height: 12 }, elevation: 12 },
  icon: { width: rs(56), height: rs(56), borderRadius: rs(16), borderWidth: 1, alignItems: 'center', justifyContent: 'center', marginBottom: rs(4) },
  buttons: { flexDirection: 'row', gap: rs(10), alignSelf: 'stretch', marginTop: rs(12) },
  flex: { flex: 1 },
});

export default ConfirmDialog;
