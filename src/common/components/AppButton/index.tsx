import * as React from 'react';
import {View, Pressable, Text, ViewStyle, TextStyle, ActivityIndicator} from 'react-native';
import {getStyles, getVariantStyles, ButtonVariant, ButtonSize} from './styles';
import { useTheme } from '../../utils/provider/themeProvider';
import AppIcon, { IconName } from '../AppIcon';
import PressableScale from '../PressableScale';

interface AppButtonType {
  containerStyle?: any;
  pressableStyle?: ViewStyle;
  disabled?: boolean;
  onPress?: () => void;
  title?: string;
  titleTextStyle?: TextStyle;
  /**
   * Design-kit look. Omit it to keep the legacy full-width orange-style button
   * that older screens use.
   */
  variant?: ButtonVariant;
  size?: ButtonSize;
  icon?: IconName;
  loading?: boolean;
}

const AppButton = ({
  containerStyle,
  pressableStyle,
  disabled,
  onPress,
  title,
  titleTextStyle,
  variant,
  size = 'md',
  icon,
  loading,
}: AppButtonType) => {
  const { theme: { themeColor } } = useTheme();
  if (variant) {
    const v = getVariantStyles(themeColor, variant, size, !!disabled);
    return (
      <View style={containerStyle}>
        <PressableScale
          disabled={disabled || loading}
          onPress={onPress}
          style={[v.button, pressableStyle]}>
          {loading ? (
            <ActivityIndicator size="small" color={v.fg} />
          ) : icon ? (
            <AppIcon name={icon} size={size === 'sm' ? 16 : 19} color={v.fg} strokeWidth={2} />
          ) : null}
          <Text style={[v.label, titleTextStyle]} numberOfLines={1}>{title}</Text>
        </PressableScale>
      </View>
    );
  }
  const Styles = getStyles(themeColor);
  return (
    <View style={[Styles.mainContainer, containerStyle]}>
      <Pressable
        disabled={disabled}
        onPress={onPress}
        style={({pressed}) => [
          Styles.pressableContainer,
          pressableStyle,
          pressed && Styles.pressedStyle,
        ]}>
        <Text style={[Styles.titleText, titleTextStyle]}>{title}</Text>
      </Pressable>
    </View>
  );
};
export {AppButton};
