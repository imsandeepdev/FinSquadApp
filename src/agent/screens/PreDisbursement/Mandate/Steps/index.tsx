import React, { useEffect, useRef } from 'react';
import { Animated, StyleProp, View, ViewStyle } from 'react-native';
import { AppIcon, AppText } from '../../../../../common/components';
import { useTheme } from '../../../../../common/utils/provider/themeProvider';
import { enterFrom, timing } from '../../../../../common/utils/motion';
import { getStyles } from './styles';

export interface Step {
  label: string;
  status: 'done' | 'current' | 'pending';
}

/** Connector between two dots: the graphite fill sweeps across when the step before it is done. */
const Line: React.FC<{ hidden?: boolean; filled?: boolean; style: StyleProp<ViewStyle>; fillStyle: StyleProp<ViewStyle> }> = ({ hidden, filled, style, fillStyle }) => {
  const fill = useRef(new Animated.Value(enterFrom(0, filled ? 1 : 0))).current;
  useEffect(() => {
    timing(fill, filled ? 1 : 0, { duration: 480, delay: 240, native: false }).start();
  }, [filled, fill]);
  return (
    <View style={style}>
      {hidden ? null : <Animated.View style={[{ height: '100%', width: fill.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] }) }, fillStyle]} />}
    </View>
  );
};

/** Horizontal 3-step tracker: graphite tick when done, crimson ring on the current step. */
const Steps: React.FC<{ steps: Step[] }> = ({ steps }) => {
  const { theme: { themeColor } } = useTheme();
  const s = getStyles(themeColor);
  return (
    <View style={s.row}>
      {steps.map((st, i) => (
        <View key={st.label} style={s.step}>
          <View style={s.track}>
            <Line style={[s.line, i === 0 && s.lineHidden]} fillStyle={s.lineDone} hidden={i === 0} filled={i > 0 && steps[i - 1].status === 'done'} />
            <View style={[s.dot, st.status === 'done' && s.dotDone, st.status === 'current' && s.dotCurrent]}>
              {st.status === 'done' ? (
                <AppIcon name="check" size={18} color={themeColor.white} strokeWidth={2.6} />
              ) : (
                <AppText variant="sm" bold tone={st.status === 'current' ? 'brand' : 'muted'}>{i + 1}</AppText>
              )}
            </View>
            <Line style={[s.line, i === steps.length - 1 && s.lineHidden]} fillStyle={s.lineDone} hidden={i === steps.length - 1} filled={st.status === 'done'} />
          </View>
          <AppText variant="xs" bold={st.status === 'current'} tone={st.status === 'pending' ? 'muted' : 'default'} align="center" style={s.label}>
            {st.label}
          </AppText>
        </View>
      ))}
    </View>
  );
};

export default Steps;
