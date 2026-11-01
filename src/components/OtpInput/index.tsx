import React, { useEffect, useRef } from 'react';
import { Animated, Pressable, StyleSheet, TextInput, View } from 'react-native';
import AppText from '../AppText';
import { useTheme } from '../../utils/provider/themeProvider';
import { responsiveSize as rs } from '../../res';
import { motionEnabled } from '../../utils/motion';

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
  const focusIdx = Math.min(value.length, length - 1);
  const shake = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (state === 'error' && motionEnabled()) {
      const step = (to: number) => Animated.timing(shake, { toValue: to, duration: 55, useNativeDriver: true });
      Animated.sequence([step(-9), step(9), step(-6), step(6), step(0)]).start();
    }
  }, [state, shake]);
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
              <AppText variant="title" num tone={state === 'error' ? 'danger' : state === 'success' ? 'success' : 'default'}>
                {ch ?? ''}
              </AppText>
            </View>
          );
        })}
      </Animated.View>
      <TextInput
        ref={ref}
        value={value}
        autoFocus={autoFocus}
        editable={state !== 'disabled'}
        onChangeText={t => onChange(t.replace(/\D/g, '').slice(0, length))}
        keyboardType="number-pad"
        textContentType="oneTimeCode"
        maxLength={length}
        style={styles.hidden}
      />
    </Pressable>
  );
};

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: rs(8) },
  box: { flex: 1, height: rs(58), borderWidth: 1.5, borderRadius: rs(10), alignItems: 'center', justifyContent: 'center' },
  hidden: { position: 'absolute', opacity: 0, width: 1, height: 1 },
});

export default OtpInput;
