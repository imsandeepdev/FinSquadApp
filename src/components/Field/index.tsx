import React from 'react';
import { StyleProp, View, ViewStyle } from 'react-native';
import AppText from '../AppText';
import { useTheme } from '../../utils/provider/themeProvider';
import { responsiveSize as rs } from '../../res';

interface FieldProps {
  label: string;
  /** Crimson asterisk after the label. */
  required?: boolean;
  /** Muted "Optional" after the label. */
  optional?: boolean;
  /** Muted helper line under the control. */
  hint?: string;
  /** Override the 12px top margin (set marginTop: 0 outside a form card). */
  style?: StyleProp<ViewStyle>;
  children: React.ReactNode;
}

/** Label + hint around a control that has no title of its own (chips, segments, steppers). Same 12px rhythm as AppTextInput. */
const Field: React.FC<FieldProps> = ({ label, required, optional, hint, style, children }) => {
  const { theme: { themeColor: c } } = useTheme();
  return (
    <View style={[{ marginTop: rs(12), gap: rs(6) }, style]}>
      <AppText variant="sm" style={{ fontWeight: '500', color: c.primaryLightText }}>
        {label}
        {required ? <AppText variant="sm" tone="brand" bold>{' *'}</AppText> : null}
        {optional ? <AppText variant="xs" tone="subtle">{'   Optional'}</AppText> : null}
      </AppText>
      {children}
      {hint ? <AppText variant="xs" tone="muted">{hint}</AppText> : null}
    </View>
  );
};

/** Equal-width columns for two side-by-side inputs. */
export const FieldRow: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <View style={{ flexDirection: 'row', gap: rs(12) }}>
    {React.Children.toArray(children).map((child, i) => (
      <View key={i} style={{ flex: 1 }}>{child}</View>
    ))}
  </View>
);

export default Field;
