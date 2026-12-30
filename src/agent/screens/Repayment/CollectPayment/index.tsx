import React, { useEffect, useState } from 'react';
import { View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import {
  AppButton, AppDatePicker, AppDropdown, AppIcon, AppText, AppTextInput, BottomSheet, ChipGroup,
  DenominationGrid, IconName, SegmentedControl, Toggle, denominationTotal,
} from '../../../../common/components';
import type { TextTone } from '../../../../common/components/AppText';
import { MFI_ROUTES } from '../../../../common/utils/const';
import { formatINR, formatNumber, maskMobile } from '../../../../common/utils/format';
import { useTheme } from '../../../../common/utils/provider/themeProvider';
import { MEMBERS, PARTIAL_REASONS, PROMISE_MAX, PROMISE_MIN, USED_UPI_REFS } from '../const';
import { CollectForm, CollectMember, PayMode, Receipt } from '../types';
import { buildReceipt } from './receipt';
import { getStyles } from './styles';

interface Props {
  visible: boolean;
  onClose: () => void;
  /** Defaults to the Geeta Nishad partial of mockup 190. */
  member?: CollectMember;
  onSaved?: (receipt: Receipt) => void;
}

const MODES: { label: string; value: PayMode }[] = [
  { label: 'Cash', value: 'cash' },
  { label: 'UPI', value: 'upi' },
  { label: 'Autopay', value: 'autopay' },
];
const PAID_BY = [
  { label: 'Self', value: 'self' },
  { label: 'Co-applicant', value: 'coApplicant' },
  { label: 'Group member', value: 'groupMember' },
];

const initialForm = (m: CollectMember): CollectForm => ({
  collected: String(m.due),
  mode: 'cash',
  upiRef: '',
  denoms: {},
  paidBy: 'self',
  reason: '',
  promiseDate: '',
  sms: true,
  ...m.prefill,
});

/** "433712908812" -> "4337 1290 8812". */
const groupDigits = (d: string) => d.replace(/(\d{4})(?=\d)/g, '$1 ');

/** Collect sheet (189 UPI full, 190 partial + promise). Saving goes to the receipt screen. */
const CollectPayment: React.FC<Props> = ({ visible, onClose, member = MEMBERS.geeta, onSaved }) => {
  const navigation = useNavigation<any>();
  const { theme: { themeColor } } = useTheme();
  const s = getStyles(themeColor);
  const [form, setForm] = useState(() => initialForm(member));
  const patch = (p: Partial<CollectForm>) => setForm(f => ({ ...f, ...p }));

  useEffect(() => {
    if (visible) setForm(initialForm(member));
  }, [visible, member]);

  const collected = Number(form.collected) || 0;
  const balance = Math.max(member.due - collected, 0);
  const partial = balance > 0;
  const overpaid = collected > member.due;
  const promiseAmount = form.promiseAmount ?? String(balance);
  const counted = denominationTotal(form.denoms);
  const upiUsed = USED_UPI_REFS.includes(form.upiRef);
  const upiValid = form.upiRef.length === 12 && !upiUsed;

  const paying = collected > 0;
  const cashOk = !paying || form.mode !== 'cash' || counted === collected;
  const upiOk = !paying || form.mode !== 'upi' || upiValid;
  const promiseOk = !partial || (!!form.reason && !!form.promiseDate && Number(promiseAmount) > 0);
  const canSave = !overpaid && cashOk && upiOk && promiseOk;

  const cashHint: { icon: IconName; tone: TextTone; color: string; text: string } =
    counted === collected
      ? { icon: 'checkCircle', tone: 'success', color: themeColor.tone.success.fg, text: `${formatINR(counted)} · matches the amount` }
      : counted === 0
      ? { icon: 'info', tone: 'muted', color: themeColor.textMuted, text: `Count the notes to match ${formatINR(collected)}` }
      : { icon: 'alert', tone: 'danger', color: themeColor.tone.danger.fg, text: `Counted ${formatINR(counted)} · needs ${formatINR(collected)}` };

  // Why "Save & print receipt" is off, in the order the officer fills the sheet.
  const blocker = overpaid
    ? 'Collected is more than the amount due'
    : !cashOk
    ? 'Count the notes to match the amount collected'
    : !upiOk
    ? 'Enter the 12-digit UPI reference'
    : !promiseOk
    ? 'Choose a reason, promise date and amount'
    : undefined;

  const save = () => {
    const receipt = buildReceipt(member, form);
    onSaved?.(receipt);
    onClose();
    navigation.navigate(MFI_ROUTES.RECEIPT, { receipt });
  };

  return (
    <BottomSheet
      visible={visible}
      onClose={onClose}
      title={`Collect · ${member.name}`}
      meta={`EMI ${member.emiNo}`}
      footer={
        <>
          {blocker ? <AppText variant="xs" tone="muted" align="center">{blocker}</AppText> : null}
          <AppButton variant="primary" size="lg" icon="printer" title="Save & print receipt" disabled={!canSave} onPress={save} />
        </>
      }>
      <View>
        <View style={s.row}>
          <View style={s.col}>
            <AppTextInput title="Amount due" prefix="₹" value={formatNumber(member.due)} locked />
          </View>
          <View style={s.col}>
            <AppTextInput
              title="Collected"
              required
              prefix="₹"
              keyboardType="number-pad"
              maxLength={7}
              value={form.collected ? formatNumber(collected) : ''}
              onChangeText={t => patch({ collected: t.replace(/\D/g, '') })}
              isError={overpaid}
              errorMessage="More than the amount due."
              verified={paying && !partial && !overpaid}
            />
          </View>
        </View>
        <AppText variant="caption" tone="muted" style={s.block}>
          {formatINR(member.due - member.arrears)} installment + {formatINR(member.arrears)} arrears
        </AppText>

        <View style={s.block}>
          <AppText variant="sm" style={s.label}>Payment mode</AppText>
          <SegmentedControl options={MODES} value={form.mode} onChange={v => patch({ mode: v as PayMode })} />
        </View>

        {paying && form.mode === 'upi' ? (
          <AppTextInput
            title="UPI reference no. (UTR)"
            required
            keyboardType="number-pad"
            maxLength={14}
            value={groupDigits(form.upiRef)}
            onChangeText={t => patch({ upiRef: t.replace(/\D/g, '').slice(0, 12) })}
            verified={upiValid}
            isError={upiUsed}
            errorMessage="This reference was already used for another payment."
            helperText={upiValid ? '12 digits · not used before' : '12 digits from the UPI app'}
            helperTone={upiValid ? 'success' : 'default'}
          />
        ) : null}

        {paying && form.mode === 'cash' ? (
          <View style={s.block}>
            <AppText variant="sm" style={s.label}>Cash denominations</AppText>
            <DenominationGrid counts={form.denoms} onChange={denoms => patch({ denoms })} />
            <View style={s.hint}>
              <AppIcon name={cashHint.icon} size={16} color={cashHint.color} />
              <AppText variant="xs" bold tone={cashHint.tone}>{cashHint.text}</AppText>
            </View>
          </View>
        ) : null}

        {paying && form.mode === 'autopay' ? (
          <AppText variant="xs" tone="muted" style={s.block}>Debited from the mandate account · no cash or reference to enter.</AppText>
        ) : null}

        {paying ? (
          <View style={s.block}>
            <AppText variant="sm" style={s.label}>Paid by</AppText>
            <ChipGroup options={PAID_BY} value={form.paidBy} onChange={paidBy => patch({ paidBy })} />
          </View>
        ) : null}

        {partial ? (
          <>
            <AppDropdown
              title="Partial reason"
              placeholder="Select a reason"
              value={form.reason}
              options={PARTIAL_REASONS}
              onSelect={reason => patch({ reason })}
            />
            <View style={s.row}>
              <View style={s.col}>
                <AppDatePicker
                  title="Promise date"
                  value={form.promiseDate}
                  minDate={PROMISE_MIN}
                  maxDate={PROMISE_MAX}
                  onChange={promiseDate => patch({ promiseDate })}
                />
              </View>
              <View style={s.col}>
                <AppTextInput
                  title="Promise amount"
                  required
                  prefix="₹"
                  keyboardType="number-pad"
                  maxLength={7}
                  value={promiseAmount}
                  onChangeText={t => patch({ promiseAmount: t.replace(/\D/g, '') })}
                />
              </View>
            </View>
          </>
        ) : null}

        <View style={s.block}>
          <Toggle label={`Send receipt SMS to ${maskMobile(member.mobile)}`} value={form.sms} onValueChange={sms => patch({ sms })} />
        </View>

        {partial ? (
          <View style={s.balance}>
            <AppText variant="sm" tone="warning">Balance carried forward</AppText>
            <AppText variant="body" bold tone="warning" num>{formatINR(balance)}</AppText>
          </View>
        ) : null}
      </View>
    </BottomSheet>
  );
};

export default CollectPayment;
