import React, { useEffect, useRef, useState } from 'react';
import { Animated, Pressable, StyleSheet, TextInput, View } from 'react-native';
import AppText from '../AppText';
import { useTheme } from '../../utils/provider/themeProvider';
import { responsiveSize as rs } from '../../res';
import { motionEnabled } from '../../utils/motion';
import { useKeyboard } from '../../utils/provider/keyboardProvider';

interface Props {
  value: string;
  onChange: (v: string) => void;
  length?: number;
  state?: 'default' | 'error' | 'success' | 'disabled';
  autoFocus?: boolean;
}

/** 6 big digit boxes backed by one hidden numeric input (SMS autofill friendly). */
const OtpInput: React.FC<Props> = ({ value, onChange, length = 6, state = 'default', autoFocus }) => {
  const { theme: { themeColor: c } } = useTheme();
  const ref = useRef<TextInput>(null);
  const { notifyFocus } = useKeyboard();
  const focusIdx = Math.min(value.length, length - 1);
  const shake = useRef(new Animated.Value(0)).current;
  // The real input is hidden, so its cursor is too: the active box draws its own while the input has focus.
  const [hasFocus, setHasFocus] = useState(false);
  const blink = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    if (!hasFocus || !motionEnabled()) return;
    const step = (to: number) => Animated.timing(blink, { toValue: to, duration: 80, delay: 450, useNativeDriver: true });
    const loop = Animated.loop(Animated.sequence([step(0), step(1)]));
    loop.start();
    return () => {
      loop.stop();
      blink.setValue(1);
    };
  }, [hasFocus, blink]);
  useEffect(() => {
    if (state !== 'error') return;
    // A wrong OTP: the keyboard comes back, so the next digit typed starts the new OTP (see onChangeText).
    ref.current?.focus();
    if (motionEnabled()) {
      const step = (to: number) => Animated.timing(shake, { toValue: to, duration: 55, useNativeDriver: true });
      Animated.sequence([step(-9), step(9), step(-6), step(6), step(0)]).start();
    }
  }, [state, shake]);

  /**
   * The wrong OTP stays in the red boxes so the person sees what was refused. The boxes are full then, so a digit typed after it
   * would be dropped and the person was stuck (had to press delete six times on a cursor that is not shown): now it replaces
   * the old OTP. Delete and a pasted or SMS-filled OTP work as before.
   */
  const typed = (text: string) => {
    const digits = text.replace(/\D/g, '');
    const replaces = state === 'error' && value.length === length && digits.length > length;
    onChange((replaces ? digits.slice(length) : digits).slice(0, length));
  };
  return (
    <Pressable onPress={() => ref.current?.focus()}>
      <Animated.View style={[styles.row, { transform: [{ translateX: shake }] }]}>
        {Array.from({ length }).map((_, i) => {
          const ch = value[i];
          const focused = state === 'default' && i === focusIdx && !(value.length === length);
          const border =
            state === 'error' ? c.tone.danger.solid
            : state === 'success' ? c.tone.success.solid
            : focused ? c.ink
            : ch ? c.primaryLightText
            : c.borderInput;
          return (
            <View
              key={i}
              style={[
                styles.box,
                { borderColor: border, backgroundColor: state === 'error' ? c.tone.danger.bg : state === 'disabled' ? c.surface3 : c.cardColor },
              ]}>
              {focused && hasFocus && !ch ? (
                <Animated.View testID="otp-cursor" style={[styles.cursor, { backgroundColor: c.appColor, opacity: blink }]} />
              ) : (
                <AppText variant="title" num tone={state === 'error' ? 'danger' : state === 'success' ? 'success' : 'default'}>
                  {ch ?? ''}
                </AppText>
              )}
            </View>
          );
        })}
      </Animated.View>
      <TextInput
        ref={ref}
        value={value}
        autoFocus={autoFocus}
        // The screen scrolls the focused input above the keyboard: without this the boxes stayed under it (Aadhaar OTP).
        onFocus={() => {
          setHasFocus(true);
          notifyFocus();
        }}
        onBlur={() => setHasFocus(false)}
        editable={state !== 'disabled'}
        onChangeText={typed}
        keyboardType="number-pad"
        textContentType="oneTimeCode"
        // Full and wrong: room for the first digit of the new OTP.
        maxLength={state === 'error' ? length * 2 : length}
        style={styles.hidden}
      />
    </Pressable>
  );
};

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: rs(8) },
  box: { flex: 1, height: rs(58), borderWidth: 1.5, borderRadius: rs(10), alignItems: 'center', justifyContent: 'center' },
  cursor: { width: 2, height: rs(24), borderRadius: 1 },
  // At the bottom of the boxes: the screen measures this input to bring the whole row into view.
  hidden: { position: 'absolute', bottom: 0, opacity: 0, width: 1, height: 1 },
});

export default OtpInput;
