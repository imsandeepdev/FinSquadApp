import React from 'react';
import { Text, TextProps, TextStyle } from 'react-native';
import { useTheme } from '../../utils/provider/themeProvider';
import { variantStyles } from './styles';

export type TextVariant = keyof typeof variantStyles;
export type TextTone =
  | 'default'
  | 'muted'
  | 'subtle'
  | 'inverse'
  | 'brand'
  | 'success'
  | 'warning'
  | 'danger'
  | 'info'
  | 'review';

interface AppTextProps extends TextProps {
  variant?: TextVariant;
  tone?: TextTone;
  /** Shortcut for fontWeight 600 on body-ish variants. */
  bold?: boolean;
  align?: TextStyle['textAlign'];
  /** Tabular figures: use for money, counts, times. */
  num?: boolean;
}

const AppText: React.FC<AppTextProps> = ({
  variant = 'body',
  tone = 'default',
  bold,
  align,
  num,
  style,
  children,
  ...rest
}) => {
  const { theme: { themeColor: c } } = useTheme();
  const color =
    tone === 'default' ? c.primaryText
    : tone === 'muted' ? c.textMuted
    : tone === 'subtle' ? c.textSubtle
    : tone === 'inverse' ? c.white
    : tone === 'brand' ? c.brandText
    : c.tone[tone].fg;
  return (
    <Text
      {...rest}
      style={[
        variantStyles[variant],
        { color },
        bold && { fontWeight: '600' },
        align && { textAlign: align },
        num && { fontVariant: ['tabular-nums'] },
        style,
      ]}>
      {children}
    </Text>
  );
};

export default AppText;
