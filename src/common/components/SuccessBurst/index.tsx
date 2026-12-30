import React, { useEffect, useRef } from 'react';
import { Animated, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { useTheme } from '../../utils/provider/themeProvider';
import { ToneName } from '../../res/colors/theme.types';
import { DURATION, EASE_OUT, motionEnabled, spring } from '../../utils/motion';
import { responsiveSize as rs } from '../../res';

const AnimatedPath = Animated.createAnimatedComponent(Path);
const CHECK = 'M6.5 12.8 10.4 16.7 17.8 8.2';
const CHECK_LEN = 18;

interface Props {
  tone?: ToneName;
  size?: number;
}

/** Success moment: a disc pops in, a ripple rolls out, the tick draws itself. */
const SuccessBurst: React.FC<Props> = ({ tone = 'success', size = 88 }) => {
  const { theme: { themeColor: c } } = useTheme();
  const t = c.tone[tone];
  const px = rs(size);
  const on = motionEnabled();
  const pop = useRef(new Animated.Value(on ? 0.5 : 1)).current;
  const ripple = useRef(new Animated.Value(on ? 0 : 1)).current;
  const draw = useRef(new Animated.Value(on ? CHECK_LEN : 0)).current;

  useEffect(() => {
    if (!on) {
      return;
    }
    spring(pop, 1).start();
    Animated.timing(ripple, { toValue: 1, duration: 900, easing: EASE_OUT, useNativeDriver: true }).start();
    Animated.timing(draw, { toValue: 0, duration: DURATION.slow, delay: 180, easing: EASE_OUT, useNativeDriver: false }).start();
  }, [on, pop, ripple, draw]);

  return (
    <View style={{ width: px * 1.5, height: px * 1.5, alignItems: 'center', justifyContent: 'center' }}>
      <Animated.View
        style={{
          position: 'absolute',
          width: px,
          height: px,
          borderRadius: px / 2,
          borderWidth: 2,
          borderColor: t.solid,
          opacity: ripple.interpolate({ inputRange: [0, 1], outputRange: [0.5, 0] }),
          transform: [{ scale: ripple.interpolate({ inputRange: [0, 1], outputRange: [1, 1.5] }) }],
        }}
      />
      <Animated.View
        style={{
          width: px,
          height: px,
          borderRadius: px / 2,
          backgroundColor: t.bg,
          borderWidth: 1.5,
          borderColor: t.border,
          alignItems: 'center',
          justifyContent: 'center',
          transform: [{ scale: pop }],
        }}>
        <Svg width={px * 0.56} height={px * 0.56} viewBox="0 0 24 24">
          <AnimatedPath d={CHECK} stroke={t.fg} strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round" fill="none" strokeDasharray={`${CHECK_LEN} ${CHECK_LEN}`} strokeDashoffset={draw} />
        </Svg>
      </Animated.View>
    </View>
  );
};

export default SuccessBurst;
