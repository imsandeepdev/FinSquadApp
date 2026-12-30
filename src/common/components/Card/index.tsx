import React from 'react';
import { StyleProp, View, ViewProps, ViewStyle } from 'react-native';
import PressableScale from '../PressableScale';
import { useTheme } from '../../utils/provider/themeProvider';
import { responsiveSize as rs } from '../../res';
import { getStyles } from './styles';

export type CardVariant = 'default' | 'well' | 'dashed' | 'selected' | 'ink';

interface CardProps extends ViewProps {
  variant?: CardVariant;
  /** true = 14 padding, false = none, number = custom. */
  padded?: boolean | number;
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
}

/** The base surface of every screen: white, 1px border, 12 radius. */
const Card: React.FC<CardProps> = ({
  variant = 'default',
  padded = true,
  onPress,
  style,
  children,
  ...rest
}) => {
  const { theme: { themeColor } } = useTheme();
  const s = getStyles(themeColor);
  const pad = padded === true ? rs(14) : padded === false ? 0 : rs(padded);
  const merged = [s.base, variant !== 'default' && s[variant], { padding: pad }, style];
  if (onPress) {
    return (
      <PressableScale onPress={onPress} scaleTo={0.985} style={merged}>
        {children}
      </PressableScale>
    );
  }
  return (
    <View {...rest} style={merged}>
      {children}
    </View>
  );
};

export default Card;
