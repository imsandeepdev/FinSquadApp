import React, { useEffect, useRef } from 'react';
import { Animated, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppText, StoryScreen } from '../../components';
import { BrandTile, Wordmark } from '../../components/BrandMark';
import { NAVIGATE_NAME } from '../../utils/const';
import { enterFrom, motionEnabled, timing } from '../../utils/motion';
import { useTheme } from '../../utils/provider/themeProvider';
import { OFFICER } from '../Microfinance/mock';
import { FILL_WIDTH, TRACK_WIDTH, getStyles } from './styles';

const SPLASH_MS = 1600;

/** First screen of every loan product: graphite, the mark eases in, then hands over to Login. */
const SplashScreen = () => {
  const navigation = useNavigation<any>();
  const { theme: { themeColor: c } } = useTheme();
  const styles = getStyles(c);
  const insets = useSafeAreaInsets();

  const tile = useRef(new Animated.Value(enterFrom(0))).current;
  const word = useRef(new Animated.Value(enterFrom(0))).current;
  const tag = useRef(new Animated.Value(enterFrom(0))).current;
  const sweep = useRef(new Animated.Value(enterFrom(0))).current;

  useEffect(() => {
    if (!motionEnabled()) {
      navigation.replace(NAVIGATE_NAME.LOGIN);
      return;
    }
    const intro = Animated.parallel([
      timing(tile, 1, { duration: 520 }),
      timing(word, 1, { duration: 400, delay: 240 }),
      timing(tag, 1, { duration: 400, delay: 480 }),
      timing(sweep, 1, { duration: 1100, delay: 300 }),
    ]);
    intro.start();
    const id = setTimeout(() => navigation.replace(NAVIGATE_NAME.LOGIN), SPLASH_MS);
    return () => {
      intro.stop();
      clearTimeout(id);
    };
  }, [navigation, tile, word, tag, sweep]);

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
            Lending partner: LoanSetu Finance Ltd · v{OFFICER.appVersion}
          </AppText>
        </View>
      </View>
    </StoryScreen>
  );
};

export default SplashScreen;
