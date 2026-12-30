import React from 'react';
import { Pressable, StyleSheet, Switch, View } from 'react-native';
import AppText from '../AppText';
import AppIcon from '../AppIcon';
import { useTheme } from '../../utils/provider/themeProvider';
import { responsiveSize as rs } from '../../res';

interface Props {
  label: string;
  description?: string;
  value: boolean;
  onValueChange: (v: boolean) => void;
  /** 'switch' (settings, add-ons) or 'checkbox' (consents, attestations). */
  variant?: 'switch' | 'checkbox';
  disabled?: boolean;
  /** Red "Required" state for a checkbox that must be ticked. */
  error?: string;
  /** Small muted code under the label ("insurance-v1"). */
  tag?: string;
}

/** Checked controls are graphite, never crimson (crimson is for the one primary action). */
const Toggle: React.FC<Props> = ({ label, description, value, onValueChange, variant = 'checkbox', disabled, error, tag }) => {
  const { theme: { themeColor: c } } = useTheme();
  return (
    <Pressable
      disabled={disabled}
      onPress={() => onValueChange(!value)}
      style={[styles.row, error ? { backgroundColor: c.tone.danger.bg, borderRadius: rs(8), padding: rs(8) } : null, disabled && { opacity: 0.5 }]}>
      {variant === 'checkbox' ? (
        <View
          style={[
            styles.box,
            { borderColor: error ? c.tone.danger.solid : value ? c.ink : c.borderInput, backgroundColor: value ? c.ink : c.cardColor },
          ]}>
          {value ? <AppIcon name="check" size={16} color={c.white} strokeWidth={3} /> : null}
        </View>
      ) : null}
      <View style={{ flex: 1 }}>
        <AppText variant="sm" bold>{label}</AppText>
        {description ? <AppText variant="xs" tone="muted">{description}</AppText> : null}
        {tag ? <AppText variant="caption" tone="subtle">{tag}</AppText> : null}
        {error ? (
          <View style={styles.err}>
            <AppIcon name="xCircle" size={14} color={c.tone.danger.fg} />
            <AppText variant="xs" tone="danger" bold>{error}</AppText>
          </View>
        ) : null}
      </View>
      {variant === 'switch' ? (
        <Switch
          value={value}
          disabled={disabled}
          onValueChange={onValueChange}
          trackColor={{ false: c.borderStrong, true: c.primaryLightText }}
          thumbColor="#FFFFFF"
        />
      ) : null}
    </Pressable>
  );
};

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: rs(12) },
  box: { width: rs(24), height: rs(24), borderRadius: rs(6), borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  err: { flexDirection: 'row', alignItems: 'center', gap: rs(4), marginTop: rs(2) },
});

export default Toggle;
