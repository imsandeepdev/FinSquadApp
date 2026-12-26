import React, { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react';
import { Animated, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import AppText from '../../components/AppText';
import AppIcon, { IconName } from '../../components/AppIcon';
import { useTheme } from './themeProvider';
import { motionEnabled, timing } from '../motion';
import { responsiveSize as rs } from '../../res';

type Tone = 'success' | 'info' | 'warning' | 'danger';
interface ToastOptions {
  tone?: Tone;
  icon?: IconName;
}
interface ToastContextProps {
  show: (message: string, options?: ToastOptions) => void;
}

// No provider (tests, isolated screens) = silent no-op instead of a crash.
const ToastContext = createContext<ToastContextProps>({ show: () => {} });

const ICONS: Record<Tone, IconName> = { success: 'checkCircle', info: 'info', warning: 'alert', danger: 'xCircle' };

/** Snackbar for "Saved", "Link sent"... Sits above the tab bar, auto hides after 2.4 s. */
export const ToastProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { theme: { themeColor: c } } = useTheme();
  const insets = useSafeAreaInsets();
  const [toast, setToast] = useState<{ message: string; tone: Tone; icon: IconName } | null>(null);
  const anim = useRef(new Animated.Value(0)).current;
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const show = useCallback(
    (message: string, options: ToastOptions = {}) => {
      const tone = options.tone ?? 'success';
      if (timer.current) {
        clearTimeout(timer.current);
      }
      setToast({ message, tone, icon: options.icon ?? ICONS[tone] });
      anim.setValue(0);
      timing(anim, 1, { duration: 240 }).start();
      timer.current = setTimeout(() => {
        timing(anim, 0, { duration: 200 }).start(() => setToast(null));
      }, motionEnabled() ? 2400 : 50);
    },
    [anim],
  );
  const value = useMemo(() => ({ show }), [show]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      {toast ? (
        <View pointerEvents="none" style={[styles.host, { bottom: insets.bottom + rs(84) }]}>
          <Animated.View
            style={[
              styles.toast,
              { backgroundColor: c.ink, opacity: anim, transform: [{ translateY: anim.interpolate({ inputRange: [0, 1], outputRange: [16, 0] }) }] },
            ]}>
            <AppIcon name={toast.icon} size={20} color={toast.tone === 'success' ? c.tone.success.solid : toast.tone === 'danger' ? c.tone.danger.solid : c.tone.warning.solid} />
            <AppText variant="sm" bold style={{ color: c.white, flexShrink: 1 }}>{toast.message}</AppText>
          </Animated.View>
        </View>
      ) : null}
    </ToastContext.Provider>
  );
};

export const useToast = () => useContext(ToastContext);

const styles = StyleSheet.create({
  host: { position: 'absolute', left: rs(16), right: rs(16), alignItems: 'center' },
  toast: { flexDirection: 'row', alignItems: 'center', gap: rs(10), paddingHorizontal: rs(16), paddingVertical: rs(12), borderRadius: rs(12), maxWidth: rs(480), shadowColor: '#000', shadowOpacity: 0.25, shadowRadius: 12, shadowOffset: { width: 0, height: 6 }, elevation: 8 },
});
