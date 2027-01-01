import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppText } from '../../components';
import { BrandTile } from '../../components/BrandMark';
import { responsiveSize as rs } from '../../res';
import { ThemeColorType } from '../../res/colors/theme.types';
import { EASE_OUT, enterFrom, motionEnabled, timing } from '../../utils/motion';
import { useTheme } from '../../utils/provider/themeProvider';
import { RememberedLogin } from '../../../reduxSaga/TypeRequest/auth/authTypes';
import { TRUST_CHIPS } from './const';

/** Where the lanyard is held, above the screen: the badge swings around it. */
const PIVOT = -120;
/** Degrees of each swing after the drop, smaller every time. */
const SWINGS = [-6, 4, -2.2, 1, 0];
const ON_BADGE = '#111317';
/** Decoration only: bar and gap widths of the barcode, repeated across the badge. It encodes nothing. */
const BARS = [2, 3, 4, 2, 1, 4];
const BAR_REPEATS = 10;

const initials = (name: string) => name.trim().split(/\s+/).map(w => w[0]).slice(0, 2).join('').toUpperCase();

interface Props {
  who: RememberedLogin;
  /** Logged in: the green "On duty" stamp lands on the badge. */
  onDuty: boolean;
  /** Keyboard up: only the name line, so the password stays in view. */
  slim: boolean;
}

/**
 * The top of the welcome-back login: the officer's staff badge on a crimson lanyard, on Login's graphite wall. It drops in and
 * swings to rest when the screen opens; with "Reduce motion" (and under jest) it is simply there.
 */
const StaffBadge: React.FC<Props> = ({ who, onDuty, slim }) => {
  const { theme: { themeColor: c } } = useTheme();
  const styles = getStyles(c);
  const { height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const drop = useRef(new Animated.Value(enterFrom(-460, 0))).current;
  const swing = useRef(new Animated.Value(0)).current;
  const rest = useRef(new Animated.Value(enterFrom(0))).current;
  const stamp = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!motionEnabled()) return;
    const run = Animated.parallel([
      Animated.sequence([
        timing(drop, 0, { duration: 620 }),
        ...SWINGS.map(to => timing(swing, to, { duration: 380, easing: EASE_OUT })),
      ]),
      timing(rest, 1, { duration: 420, delay: 760 }),
    ]);
    run.start();
    return () => run.stop();
  }, [drop, swing, rest]);

  useEffect(() => {
    if (onDuty) Animated.spring(stamp, { toValue: 1, useNativeDriver: true, speed: 18, bounciness: 12 }).start();
    else stamp.setValue(0);
  }, [onDuty, stamp]);

  if (slim) {
    return (
      <View style={[styles.wall, styles.wallSlim]}>
        <BrandTile size={34} />
        <View style={styles.flex}>
          <AppText variant="body" bold numberOfLines={1} style={{ color: c.white }}>{who.name}</AppText>
          <AppText variant="xs" numberOfLines={1} style={{ color: c.inkMuted }}>{[who.role, who.staffId, who.branch].filter(Boolean).join(' · ')}</AppText>
        </View>
      </View>
    );
  }

  return (
    // About half the screen, so the password and the button stay above the fold on a small phone.
    <View style={{ height: Math.max(rs(380), Math.min(rs(470), height * 0.54)) }}>
      {/* The wall clips its orbs to the rounded corners; the lanyard is outside it, so it can run up over the status bar. */}
      <View pointerEvents="none" style={[styles.wall, StyleSheet.absoluteFill]}>
        <View style={styles.orbBig} />
        <View style={styles.orbSmall} />
      </View>
      <Animated.View
        style={[
          styles.hang,
          {
            // From the very top of the screen, and a little above it so no gap shows while it swings.
            marginTop: -(insets.top + rs(40)),
            transformOrigin: ['50%', PIVOT, 0],
            transform: [{ translateY: drop }, { rotate: swing.interpolate({ inputRange: [-10, 10], outputRange: ['-10deg', '10deg'] }) }],
          },
        ]}>
        <View style={styles.strap} />
        <View style={styles.clip} />
        <View style={styles.card} accessible accessibilityLabel={`Staff badge. ${who.name}, ${who.role ? `${who.role}, ` : ''}${who.staffId}${who.branch ? `, ${who.branch}` : ''}`}>
          <View style={styles.slot} />
          <View style={styles.brand}>
            <BrandTile size={18} />
            <AppText variant="sm" bold style={{ color: c.appColor }}>LoanSetu</AppText>
          </View>
          <View style={styles.face}>
            <AppText variant="title" style={{ color: c.white }}>{initials(who.name)}</AppText>
          </View>
          <AppText variant="h" numberOfLines={1} style={styles.onBadge}>{who.name}</AppText>
          {who.role ? <AppText variant="sm" bold align="center" numberOfLines={1} style={styles.role}>{who.role}</AppText> : null}
          <AppText variant="sm" align="center" style={styles.muted}>{who.staffId}</AppText>
          {who.branch ? <AppText variant="sm" align="center" numberOfLines={1} style={styles.muted}>{who.branch}</AppText> : null}
          <View style={styles.bars} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
            {Array.from({ length: BAR_REPEATS * BARS.length }, (_, i) => (
              <View key={i} style={{ width: BARS[i % BARS.length], backgroundColor: i % 2 ? 'transparent' : ON_BADGE }} />
            ))}
          </View>
          {onDuty ? (
            <Animated.View
              style={[styles.stamp, { opacity: stamp, transform: [{ rotate: '-4deg' }, { scale: stamp.interpolate({ inputRange: [0, 1], outputRange: [2.2, 1] }) }] }]}>
              <AppText variant="body" bold style={{ color: c.tone.success.fg }}>ON DUTY</AppText>
            </Animated.View>
          ) : null}
        </View>
      </Animated.View>
      <Animated.View style={[styles.foot, { opacity: rest }]}>
        <AppText variant="body" bold style={{ color: c.white }}>{onDuty ? `Have a good day, ${who.name.split(' ')[0]}` : `Welcome back, ${who.name.split(' ')[0]}`}</AppText>
        <View style={styles.chips}>
          {TRUST_CHIPS.map(t => (
            <View key={t.label} style={styles.chip}>
              <AppText variant="caption" bold style={{ color: c.white }}>{t.label}</AppText>
            </View>
          ))}
        </View>
      </Animated.View>
    </View>
  );
};

const getStyles = (c: ThemeColorType) =>
  StyleSheet.create({
    wall: { backgroundColor: c.ink, borderBottomLeftRadius: rs(36), borderBottomRightRadius: rs(36), overflow: 'hidden' },
    wallSlim: { flexDirection: 'row', alignItems: 'center', gap: rs(12), paddingHorizontal: rs(20), paddingVertical: rs(14), borderBottomLeftRadius: rs(28), borderBottomRightRadius: rs(28) },
    flex: { flex: 1 },
    orbBig: { position: 'absolute', width: rs(260), height: rs(260), borderRadius: rs(130), right: -rs(110), top: -rs(60), backgroundColor: 'rgba(200,16,46,0.22)' },
    orbSmall: { position: 'absolute', width: rs(130), height: rs(130), borderRadius: rs(65), left: -rs(45), bottom: rs(40), backgroundColor: 'rgba(255,255,255,0.05)' },
    // The strap takes the room that is left, so the badge always sits just above the greeting.
    hang: { flex: 1, alignItems: 'center' },
    strap: { flex: 1, width: rs(26), backgroundColor: c.appColor },
    clip: { width: rs(20), height: rs(20), marginTop: -rs(7), marginBottom: -rs(9), borderWidth: 4, borderColor: '#B9BFC9', borderRadius: rs(6), zIndex: 1 },
    card: {
      width: rs(244), alignItems: 'center', gap: rs(2), paddingTop: rs(28), paddingBottom: rs(18), paddingHorizontal: rs(18), borderRadius: rs(22), backgroundColor: '#FFFFFF',
      shadowColor: '#000', shadowOpacity: 0.45, shadowRadius: 24, shadowOffset: { width: 0, height: 18 }, elevation: 16,
    },
    slot: { position: 'absolute', top: rs(9), width: rs(46), height: rs(9), borderRadius: rs(5), backgroundColor: ON_BADGE },
    brand: { flexDirection: 'row', alignItems: 'center', gap: rs(7) },
    face: { width: rs(76), height: rs(76), marginTop: rs(8), marginBottom: rs(8), borderRadius: rs(24), alignItems: 'center', justifyContent: 'center', backgroundColor: ON_BADGE },
    // The badge is white in both themes.
    onBadge: { color: ON_BADGE },
    muted: { color: '#5B6270' },
    role: { color: c.appColor },
    bars: { flexDirection: 'row', height: rs(28), marginTop: rs(10) },
    stamp: { position: 'absolute', bottom: rs(12), paddingHorizontal: rs(16), paddingVertical: rs(4), borderWidth: 3, borderColor: c.tone.success.fg, borderRadius: rs(8), backgroundColor: '#FFFFFF' },
    foot: { alignItems: 'center', gap: rs(10), paddingTop: rs(18), paddingBottom: rs(20) },
    chips: { flexDirection: 'row', gap: rs(6) },
    chip: { paddingHorizontal: rs(10), paddingVertical: rs(4), borderRadius: rs(999), backgroundColor: 'rgba(255,255,255,0.09)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.14)' },
  });

export default StaffBadge;
