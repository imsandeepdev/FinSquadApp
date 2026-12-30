import React from 'react';
import { View } from 'react-native';
import { AppIcon, AppText } from '../../../../common/components';
import { useTheme } from '../../../../common/utils/provider/themeProvider';
import { getStyles, layout } from './styles';

interface Props {
  label: string;
  required?: boolean;
  optional?: boolean;
  /** Children are AppDropdown / AppDatePicker (they carry their own top margin). */
  pullUp?: boolean;
  /** Server message of this field (VALIDATION `fields`). */
  error?: string;
  children: React.ReactNode;
}

/** Label with the red asterisk for controls that have none of their own (dropdown, date, stepper, chips). */
const FormField: React.FC<Props> = ({ label, required, optional, pullUp, error, children }) => {
  const { theme: { themeColor: c } } = useTheme();
  const s = getStyles(c);
  return (
    <View style={s.field}>
      <AppText variant="sm" style={s.label}>
        {label}
        {required ? <AppText variant="sm" bold style={s.star}>{' *'}</AppText> : null}
        {optional ? <AppText variant="xs" tone="subtle">{'   Optional'}</AppText> : null}
      </AppText>
      <View style={pullUp && s.pullUp}>{children}</View>
      {error ? <AppText variant="xs" tone="danger" style={s.error}>{error}</AppText> : null}
    </View>
  );
};

export const formBody = layout.body;

/** Result line under a field: green check when the rule passes, vermilion cross (never colour alone) when it fails. */
export const FieldNote: React.FC<{ ok: boolean; text: string }> = ({ ok, text }) => {
  const { theme: { themeColor: c } } = useTheme();
  const s = getStyles(c);
  const tone = ok ? 'success' : 'danger';
  return (
    <View style={s.note}>
      <AppIcon name={ok ? 'checkCircle' : 'xCircle'} size={16} color={c.tone[tone].fg} />
      <AppText variant="xs" bold tone={tone} style={s.noteText}>{text}</AppText>
    </View>
  );
};

/** Two (or more) equal columns for short fields. */
export const FormRow: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <View style={layout.row}>
    {React.Children.toArray(children).map((child, i) => (
      <View key={i} style={layout.col}>{child}</View>
    ))}
  </View>
);

export default FormField;
