import React, { useState } from 'react';
import { TextInput, View } from 'react-native';
import { AppText } from '../../../../../common/components';
import { useTheme } from '../../../../../common/utils/provider/themeProvider';
import { useKeyboard } from '../../../../../common/utils/provider/keyboardProvider';
import { useFormField } from '../../../../../common/utils/provider/formFocusProvider';
import { formatINR, formatNumber } from '../../../../../common/utils/format';
import { LineDef, Values } from '../types';
import { num } from '../utils';
import { getStyles } from './styles';

interface LineProps {
  line: LineDef;
  values: Values;
  onChange?: (key: string, value: string) => void;
  error?: string;
}

/** Label | boxed number input | unit (+ "≈ ₹x/mo" for yearly and seasonal amounts). */
const MoneyLine: React.FC<LineProps & { divider: boolean }> = ({ line, values, onChange, error, divider }) => {
  const { theme: { themeColor } } = useTheme();
  const s = getStyles(themeColor);
  const [focused, setFocused] = useState(false);
  const raw = values[line.key] ?? '';
  const editable = !line.readOnly && !!onChange;
  const { notifyFocus } = useKeyboard();
  const field = useFormField({ enabled: editable, filled: !!raw, focus: () => field.node.current?.focus() });
  // Group digits only when the field is at rest, so typing never moves the cursor.
  const shown = line.plain || focused || !raw ? raw : formatNumber(Number(raw));
  const unit = typeof line.unit === 'function' ? line.unit(values) : line.unit;
  const sub = line.sub ?? (line.per && num(raw) > 0 ? `≈ ${formatINR(Math.round(num(raw) / 12))}/mo` : undefined);
  return (
    <View style={[s.row, divider && s.rowDivider]}>
      <View style={s.main}>
        <AppText variant="sm" style={s.label}>{line.label}</AppText>
        <View style={[s.box, focused && s.boxFocused, !!error && s.boxError, !editable && s.boxReadOnly]}>
          {line.plain ? null : <AppText style={s.prefix}>₹</AppText>}
          <TextInput
            ref={field.node}
            value={shown}
            editable={editable}
            onChangeText={t => onChange?.(line.key, t.replace(line.plain ? /[^0-9.]/g : /\D/g, ''))}
            onFocus={() => {
              setFocused(true);
              notifyFocus();
            }}
            onBlur={() => setFocused(false)}
            keyboardType={line.plain ? 'decimal-pad' : 'number-pad'}
            placeholder="0"
            placeholderTextColor={themeColor.textSubtle}
            maxLength={9}
            selectTextOnFocus
            onSubmitEditing={field.goNext}
            returnKeyType={field.returnKeyType}
            submitBehavior={field.returnKeyType === 'next' ? 'submit' : undefined}
            style={s.input}
          />
        </View>
        <View style={s.unit}>
          <AppText variant="xs" tone="muted" num>{unit}</AppText>
          {sub ? <AppText variant="caption" tone="muted" num>{sub}</AppText> : null}
        </View>
      </View>
      {error ? <AppText variant="xs" tone="danger" bold>{error}</AppText> : null}
    </View>
  );
};

interface Props {
  lines: LineDef[];
  values: Values;
  onChange?: (key: string, value: string) => void;
  /** Inline message per line key. */
  errors?: Record<string, string | undefined>;
}

const MoneyLines: React.FC<Props> = ({ lines, values, onChange, errors }) => (
  <View>
    {lines.map((l, i) => (
      <MoneyLine key={l.key} line={l} values={values} onChange={onChange} error={errors?.[l.key]} divider={i > 0} />
    ))}
  </View>
);

/** Tinted full-width total at the foot of a card (green = income, vermilion = expenses). */
export const TotalStrip: React.FC<{ label: string; amount: number; tone: 'success' | 'danger' }> = ({ label, amount, tone }) => {
  const { theme: { themeColor } } = useTheme();
  const s = getStyles(themeColor);
  const t = themeColor.tone[tone];
  return (
    <View style={[s.totalStrip, { backgroundColor: t.bg }]}>
      <AppText variant="sm" bold numberOfLines={2} style={[s.grow, { color: t.fg }]}>{label}</AppText>
      <AppText variant="h" num style={{ color: t.fg }}>{formatINR(amount)}</AppText>
    </View>
  );
};

export default MoneyLines;
