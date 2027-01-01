import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, KeyboardAvoidingView, Modal, PanResponder, Platform, Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import AppText from '../AppText';
import { useTheme } from '../../utils/provider/themeProvider';
import { FormFocusProvider } from '../../utils/provider/formFocusProvider';
import { SCREEN, responsiveSize as rs } from '../../res';
import { motionEnabled, spring, timing } from '../../utils/motion';
import { Handoff } from '../Skeleton';
import { setReceded } from '../../utils/motion/recede';
import { getStyles } from './styles';

interface Props {
  visible: boolean;
  onClose: () => void;
  title?: string;
  /** Muted text or chip at the right of the title (e.g. "EMI 1 of 24"). */
  meta?: React.ReactNode;
  /** Buttons pinned under the scrolling body. */
  footer?: React.ReactNode;
  /** Max height as a share of the screen. */
  maxHeight?: number;
  children?: React.ReactNode;
}

const OFF = SCREEN.height;

/**
 * Modal bottom sheet: springs up, backdrop fades, drag the handle/title down to dismiss,
 * tap outside or Android back to close. Body scrolls, footer stays pinned.
 */
const BottomSheet: React.FC<Props> = ({ visible, onClose, title, meta, footer, maxHeight = 0.88, children }) => {
  const { theme: { themeColor } } = useTheme();
  const insets = useSafeAreaInsets();
  const s = getStyles(themeColor);
  const [mounted, setMounted] = useState(visible);
  const y = useRef(new Animated.Value(OFF)).current;
  const fade = useRef(new Animated.Value(0)).current;
  const closeRef = useRef(onClose);
  closeRef.current = onClose;

  useEffect(() => {
    if (visible) {
      setMounted(true);
      y.setValue(motionEnabled() ? OFF : 0);
      spring(y, 0).start();
      timing(fade, 1, { duration: 220 }).start();
    } else if (mounted) {
      if (!motionEnabled()) {
        setMounted(false);
        return;
      }
      Animated.parallel([timing(y, OFF, { duration: 240 }), timing(fade, 0, { duration: 200 })]).start(() => setMounted(false));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible]);

  // The screen behind steps back while the sheet is up, also when the sheet is taken away while open.
  useEffect(() => {
    if (!visible) return;
    setReceded(true);
    return () => setReceded(false);
  }, [visible]);

  const pan = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dy) > 4,
        onPanResponderMove: (_, g) => g.dy > 0 && y.setValue(g.dy),
        onPanResponderRelease: (_, g) => {
          if (g.dy > 110 || g.vy > 0.9) {
            closeRef.current();
          } else {
            spring(y, 0).start();
          }
        },
      }),
    [y],
  );

  if (!mounted) {
    return null;
  }
  return (
    <Modal visible transparent animationType="none" onRequestClose={onClose} statusBarTranslucent>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <View style={{ flex: 1, justifyContent: 'flex-end' }}>
          <Animated.View pointerEvents="none" style={[{ position: 'absolute', top: 0, bottom: 0, left: 0, right: 0, backgroundColor: themeColor.overlay, opacity: fade }]} />
          <Pressable style={{ flex: 1 }} onPress={onClose} />
          <Animated.View
            style={[s.sheet, { maxHeight: SCREEN.height * maxHeight, paddingBottom: Math.max(insets.bottom, rs(12)), transform: [{ translateY: y }] }]}>
            <View {...pan.panHandlers}>
              <View style={s.grab} />
              {title ? (
                <View style={s.head}>
                  <AppText variant="h" style={{ flex: 1, fontSize: rs(20) }}>{title}</AppText>
                  {typeof meta === 'string' ? <AppText variant="sm" tone="muted">{meta}</AppText> : meta}
                </View>
              ) : null}
            </View>
            <ScrollView contentContainerStyle={s.body} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} bounces={false}>
              <FormFocusProvider><Handoff style={s.handoff}>{children}</Handoff></FormFocusProvider>
            </ScrollView>
            {footer ? <View style={s.foot}>{footer}</View> : null}
          </Animated.View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
};

export default BottomSheet;
