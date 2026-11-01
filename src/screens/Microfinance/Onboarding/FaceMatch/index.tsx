import React, { useEffect, useRef, useState } from 'react';
import { Animated, Platform, Pressable, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Path } from 'react-native-svg';
import { AnimatedNumber, AppButton, AppIcon, AppText, Reveal, ScreenLayout, StatusChip } from '../../../../components';
import { useTheme } from '../../../../utils/provider/themeProvider';
import { motionEnabled } from '../../../../utils/motion';
import { responsiveSize as rs } from '../../../../res';
import { MFI_ROUTES } from '../../../../utils/const';
import FacePhoto from '../FacePhoto';
import { CAPTURE, CHECK_MS, LIVENESS, MATCH } from './const';
import { getStyles } from './styles';

const FaceMatchScreen = () => {
  const navigation = useNavigation<any>();
  const { theme: { themeColor: c } } = useTheme();
  const insets = useSafeAreaInsets();
  const s = getStyles(c);

  // Number of liveness checks passed. The scan plays on open and on Retake; with motion off it starts complete (the mockup).
  const [passed, setPassed] = useState(motionEnabled() ? 0 : LIVENESS.length);
  const [scan, setScan] = useState(0);
  const pulse = useRef(new Animated.Value(1)).current;
  const matched = passed >= LIVENESS.length;

  useEffect(() => {
    if (matched) return;
    const t = setTimeout(() => setPassed(n => n + 1), motionEnabled() ? CHECK_MS : 0);
    return () => clearTimeout(t);
  }, [matched, passed]);

  // The guide oval pulses once at the start of every scan.
  useEffect(() => {
    if (!motionEnabled()) return;
    const pulseOnce = Animated.sequence([
      Animated.timing(pulse, { toValue: 1.05, duration: 280, useNativeDriver: true }),
      Animated.timing(pulse, { toValue: 1, duration: 320, useNativeDriver: true }),
    ]);
    pulseOnce.start();
    return () => pulseOnce.stop();
  }, [scan, pulse]);

  const retake = () => {
    setPassed(0);
    setScan(n => n + 1);
  };

  return (
    <ScreenLayout
      inkStatusBar
      scroll={false}
      contentStyle={s.body}
      header={
        <View style={s.header}>
          <Pressable onPress={() => navigation.goBack()} hitSlop={8} accessibilityRole="button" accessibilityLabel="Close" style={s.iconBtn}>
            <AppIcon name="x" size={24} color={c.white} />
          </Pressable>
          <AppText variant="h" tone="inverse" style={s.title}>Live photo</AppText>
          <View style={s.iconBtn} />
        </View>
      }
      footer={
        <View style={[s.footer, { paddingBottom: rs(12) + (Platform.OS === 'ios' ? insets.bottom : 0) }]}>
          {matched ? null : <AppText variant="xs" align="center" style={s.muted}>Use photo unlocks when the face match passes</AppText>}
          <AppButton
            title="Use photo"
            variant="primary"
            disabled={!matched}
            onPress={() => navigation.navigate(MFI_ROUTES.PERSONAL_DETAILS)}
          />
          <Pressable onPress={retake} hitSlop={8} accessibilityRole="button" style={s.retake}>
            <AppIcon name="refresh" size={16} color={c.white} />
            <AppText variant="sm" bold tone="inverse">Retake</AppText>
          </Pressable>
        </View>
      }>
      <Animated.View style={[s.oval, { transform: [{ scale: pulse }] }]}>
        {/* Placeholder camera feed (no real camera in the mock). */}
        <Svg width="70%" height="75%" viewBox="0 0 140 190">
          <Path d="M10 190c0-48 26-80 60-80s60 32 60 80z" fill="#4B3B52" />
          <Circle cx="70" cy="66" r="42" fill="#7A6352" />
        </Svg>
      </Animated.View>

      <View style={s.chips}>
        {LIVENESS.map((label, i) =>
          i < passed ? (
            <Reveal key={label} distance={6}>
              <StatusChip label={label} tone="success" icon="check" size="lg" solid keepCase />
            </Reveal>
          ) : (
            <View key={label} style={s.chipPending}>
              <AppIcon name="clock" size={14} color={c.inkMuted} />
              <AppText variant="caption" bold style={s.muted}>{label}</AppText>
            </View>
          ),
        )}
      </View>

      <View style={s.compare}>
        <View style={s.compareRow}>
          <FacePhoto width={64} height={76} tone="warm" />
          <View style={s.score}>
            <AppText variant="caps" style={s.muted}>Face match</AppText>
            {matched ? (
              <AnimatedNumber variant="display" num value={MATCH.score} format={n => `${Math.round(n)}%`} style={[s.scoreValue, s.scoreOk]} />
            ) : (
              <AppText variant="display" num style={[s.scoreValue, s.muted]}>--</AppText>
            )}
            {matched ? (
              // index 8 = the longest Reveal delay, so "Matched" lands as the count finishes
              <Reveal index={8} distance={6}>
                <StatusChip label="Matched" tone="success" icon="check" size="lg" solid keepCase />
              </Reveal>
            ) : (
              <AppText variant="xs" style={s.muted}>Checking…</AppText>
            )}
          </View>
          <FacePhoto width={64} height={76} tone="cool" />
        </View>
        <View style={s.captions}>
          <AppText variant="caption" style={s.muted}>{`Live · ${CAPTURE.time} · ${CAPTURE.accuracy}`}</AppText>
          <AppText variant="caption" style={s.muted}>{`pass at ${MATCH.pass}+`}</AppText>
          <AppText variant="caption" style={s.muted}>Aadhaar photo</AppText>
        </View>
      </View>
    </ScreenLayout>
  );
};

export default FaceMatchScreen;
