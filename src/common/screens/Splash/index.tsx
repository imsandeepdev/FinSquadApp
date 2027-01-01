import React, { useEffect, useRef, useState } from 'react';
import { Animated, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppText, StoryScreen } from '../../components';
import { BrandTile, Wordmark } from '../../components/BrandMark';
import { NAVIGATE_NAME } from '../../utils/const';
import { enterFrom, motionEnabled, timing } from '../../utils/motion';
import { useTheme } from '../../utils/provider/themeProvider';
import { useRole } from '../../utils/provider/roleProvider';
import { loadPending } from '../../../reduxSaga/Config';
import { PHONE_KNOWN, markPhoneKnown, roleFromUser } from '../../../reduxSaga/Helper/auth/authHelper';
import { branchRequests } from '../../../reduxSaga/Slice/branch/branchSlice';
import { STAFF_APP } from '../../../staff/nav';
import { authRequests } from '../../../reduxSaga/Slice/auth/authSlice';
import { useAppDispatch } from '../../../reduxSaga/Store';
import { AgentUser } from '../../../reduxSaga/TypeRequest/auth/authTypes';
import { useDevice } from '../../utils/device';
import { FILL_WIDTH, TRACK_WIDTH, getStyles } from './styles';

const SPLASH_MS = 1600;

/**
 * First screen: graphite, the mark eases in while the saved token is checked (API 2, /mobile/me).
 * A valid session goes straight to Home; otherwise Login, or "Register this phone" the very first time the app opens on a phone.
 */
const SplashScreen = () => {
  const navigation = useNavigation<any>();
  const { theme: { themeColor: c } } = useTheme();
  const styles = getStyles(c);
  const insets = useSafeAreaInsets();
  const dispatch = useAppDispatch();
  const { setRole } = useRole();
  const device = useDevice();
  // undefined = still checking; null = no valid session; a user = logged in.
  const [session, setSession] = useState<AgentUser | null | undefined>(undefined);
  // undefined = still reading; false = nobody has registered or logged in on this phone yet.
  const [known, setKnown] = useState<boolean | undefined>(undefined);
  const [introDone, setIntroDone] = useState(!motionEnabled());

  const tile = useRef(new Animated.Value(enterFrom(0))).current;
  const word = useRef(new Animated.Value(enterFrom(0))).current;
  const tag = useRef(new Animated.Value(enterFrom(0))).current;
  const sweep = useRef(new Animated.Value(enterFrom(0))).current;

  // Which Home a logged-in person has (menu, API 94): the field agent's `MainApp` or the branch's `StaffApp`. undefined = not known yet.
  const [home, setHome] = useState<string | undefined>(undefined);
  useEffect(() => {
    dispatch(authRequests.restoreSession(undefined, {
      onSuccess: res => {
        setSession(res?.user ?? null);
        // A server without the menu, or no answer and none kept on the phone: the agent's Home, as before.
        if (res?.user) dispatch(branchRequests.fetchMenu(undefined, { onSuccess: menu => setHome(menu.home === 'BRANCH' ? STAFF_APP : 'MainApp'), onError: () => setHome('MainApp') }));
      },
      onError: () => setSession(null), // offline / expired: sign in again
    }));
  }, [dispatch]);

  useEffect(() => {
    // Storage that cannot be read: Login, which also has the Register button.
    loadPending<boolean>(PHONE_KNOWN).then(v => setKnown(!!v)).catch(() => setKnown(true));
  }, []);

  // Leave when the intro has played and both checks answered.
  useEffect(() => {
    if (!introDone || session === undefined || known === undefined || (session && !home)) return;
    if (session) {
      // A phone that was logged in before this rule existed.
      markPhoneKnown();
      setRole(roleFromUser(session));
      navigation.replace(home!);
    } else {
      navigation.replace(known ? NAVIGATE_NAME.LOGIN : NAVIGATE_NAME.REGISTER);
    }
  }, [introDone, session, known, home, navigation, setRole]);

  useEffect(() => {
    if (!motionEnabled()) return;
    const intro = Animated.parallel([
      timing(tile, 1, { duration: 520 }),
      timing(word, 1, { duration: 400, delay: 240 }),
      timing(tag, 1, { duration: 400, delay: 480 }),
      timing(sweep, 1, { duration: 1100, delay: 300 }),
    ]);
    intro.start();
    const id = setTimeout(() => setIntroDone(true), SPLASH_MS);
    return () => {
      intro.stop();
      clearTimeout(id);
    };
  }, [tile, word, tag, sweep]);

  const rise = (v: Animated.Value) => ({
    opacity: v,
    transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [8, 0] }) }],
  });

  return (
    <StoryScreen
      statusBarStyle="light-content"
      statusBarBackgroundColor={c.ink}
      statusBarIosStyle={{ backgroundColor: c.ink }}
      androidBottomIntense={false}>
      <View style={styles.root}>
        <View style={styles.center}>
          <Animated.View
            style={{ opacity: tile, transform: [{ scale: tile.interpolate({ inputRange: [0, 1], outputRange: [0.7, 1] }) }] }}>
            <BrandTile size={84} />
          </Animated.View>
          <Animated.View style={rise(word)}>
            <Wordmark size={30} inverse />
          </Animated.View>
          <Animated.View style={rise(tag)}>
            <AppText variant="caps" style={styles.tagline}>Agent</AppText>
          </Animated.View>
        </View>
        <View style={[styles.bottom, { paddingBottom: insets.bottom + 20 }]}>
          <View style={styles.track}>
            <View style={styles.trackBg} />
            <Animated.View
              style={[
                styles.fill,
                { transform: [{ translateX: sweep.interpolate({ inputRange: [0, 1], outputRange: [-FILL_WIDTH, TRACK_WIDTH] }) }] },
              ]}
            />
          </View>
          <AppText variant="caption" style={styles.footer}>
            Lending partner: LoanSetu Finance Ltd · v{device.appVersion}
          </AppText>
        </View>
      </View>
    </StoryScreen>
  );
};

export default SplashScreen;
