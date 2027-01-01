import React, { useEffect, useRef } from 'react';
import { Animated, StyleProp, TextStyle, View } from 'react-native';
import AppText, { TextVariant } from '../AppText';
import { variantStyles } from '../AppText/styles';
import { enterFrom, timing } from '../../utils/motion';

const DIGITS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];
/** One digit on a strip of 0 to 9: it moves only when its own value changes. */
const Digit: React.FC<{ d: number; line: number; variant: TextVariant; style?: StyleProp<TextStyle> }> = ({ d, line, variant, style }) => {
  const y = useRef(new Animated.Value(enterFrom(0, -d * line))).current;
  useEffect(() => { timing(y, -d * line, { duration: 350 }).start(); }, [d, line, y]);
  return (
    <View style={{ height: line, overflow: 'hidden' }}>
      <Animated.View style={{ transform: [{ translateY: y }] }}>
        {DIGITS.map(n => <AppText key={n} variant={variant} num style={[style, { height: line }]}>{n}</AppText>)}
      </Animated.View>
    </View>
  );
};

/**
 * A number as text ("₹1,24,500") whose changed digits roll; the other characters stand still.
 * Digits are keyed from the right, so a digit keeps its place when the number grows. A screen reader gets the whole text.
 */
const RollingText: React.FC<{ text: string; variant?: TextVariant; style?: StyleProp<TextStyle> }> = ({ text, variant = 'display', style }) => {
  const line = (variantStyles[variant] as TextStyle).lineHeight ?? 24;
  return (
    <View style={{ flexDirection: 'row' }} accessible accessibilityRole="text" accessibilityLabel={text}>
      {[...text].map((ch, i) => (/\d/.test(ch)
        ? <Digit key={text.length - i} d={Number(ch)} line={line} variant={variant} style={style} />
        : <AppText key={text.length - i} variant={variant} num style={[style, { height: line }]}>{ch}</AppText>))}
    </View>
  );
};

export default RollingText;
