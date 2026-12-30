import React, { useRef } from 'react';
import { Animated, Pressable, PressableProps, StyleProp, ViewStyle } from 'react-native';
import { motionEnabled, spring } from '../../utils/motion';

interface Props extends Omit<PressableProps, 'style'> {
  style?: StyleProp<ViewStyle>;
  /** Scale while pressed (0.97 buttons, 0.985 big cards). */
  scaleTo?: number;
}

/** Pressable that gives a small spring "press-in" so every tap feels physical. */
const PressableScale: React.FC<Props> = ({ style, scaleTo = 0.97, onPressIn, onPressOut, children, ...rest }) => {
  const scale = useRef(new Animated.Value(1)).current;
  const go = (to: number) => motionEnabled() && spring(scale, to).start();
  return (
    <Pressable
      {...rest}
      onPressIn={e => {
        go(scaleTo);
        onPressIn?.(e);
      }}
      onPressOut={e => {
        go(1);
        onPressOut?.(e);
      }}>
      <Animated.View style={[style, { transform: [{ scale }] }]}>{children as React.ReactNode}</Animated.View>
    </Pressable>
  );
};

export default PressableScale;
