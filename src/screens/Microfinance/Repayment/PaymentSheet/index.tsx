import React, { useEffect, useState } from 'react';
import { View } from 'react-native';
import { AppButton, AppIcon, AppText, AppTextInput, BottomSheet, ChipGroup, DenominationCounts, DenominationGrid, SegmentedControl, denominationTotal } from '../../../../components';
import { useTheme } from '../../../../utils/provider/themeProvider';
import { cleanAmount, formatMoney, paise } from '../../../../utils/format';
import { isSessionError } from '../../../../reduxSaga/Helper/common/apiHelper';
import { NOTHING_SAVED, denominationsBody } from '../../../../reduxSaga/Helper/collect/collectHelper';
import { collectRequests } from '../../../../reduxSaga/Slice/collect/collectSlice';
import { LoanAccount, LoanReceipt, PayModeCode } from '../../../../reduxSaga/TypeRequest/collect';
import { useCollectApi } from '../../useStageApi';
import { getStyles } from '../CollectPayment/styles';

interface Props {
  visible: boolean;
  onClose: () => void;
  loan: LoanAccount;
  onSaved: (receipt: LoanReceipt, repeated: boolean) => void;
}

/** Collect a payment (61) in cash (notes counted) or by UPI. The saga keeps the entry on the phone until the server answers. */
const PaymentSheet: React.FC<Props> = ({ visible, onClose, loan, onSaved }) => {
  const { theme: { themeColor } } = useTheme();
  const s = getStyles(themeColor);
  const { dispatch, call } = useCollectApi();
  const saving = call('pay').loading;
  const asked = Math.min(loan.most, loan.dueNow || loan.next?.amount || 0);
  const [amount, setAmount] = useState('');
  const [mode, setMode] = useState<PayModeCode>('CASH');
  const [reference, setReference] = useState('');
  const [counts, setCounts] = useState<DenominationCounts>({});
  const [paidBy, setPaidBy] = useState('SELF');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState('');

  useEffect(() => {
    if (!visible) return;
    setAmount(asked ? String(asked) : '');
    setMode(loan.modes[0]?.value ?? 'CASH');
    setReference('');
    setCounts({});
    setPaidBy(loan.paidByOptions[0]?.value ?? 'SELF');
    setErrors({});
    setMessage('');
    // Filled once per opening: a loan that refreshes below must not wipe what was typed.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible]);

  const value = Number(amount) || 0;
  const counted = denominationTotal(counts);
  const cash = mode === 'CASH';
  const tooMuch = paise(value) > paise(loan.most);
  const matches = paise(counted) === paise(value);
  const blocker =
    value <= 0 ? 'Enter the amount'
    : tooMuch ? `At most ${formatMoney(loan.most)} now`
    : cash && !matches ? 'Count the notes to match the amount'
    : !cash && reference.length !== 12 ? 'Enter the 12-digit UPI reference'
    : undefined;

  const edit = (key: string, set: () => void) => {
    set();
    setMessage('');
    setErrors(e => ({ ...e, [key]: '' }));
  };

  const save = () =>
    dispatch(
      collectRequests.pay(
        {
          loanId: loan.loanId,
          form: { amount: value, mode, paidBy, ...(cash ? { denominations: denominationsBody(counts) } : { reference }) },
        },
        {
          onSuccess: res => onSaved(res.receipt, res.repeated),
          onError: e => {
            if (isSessionError(e)) return;
            // Nothing was saved: the form stays with the message at its field.
            if (NOTHING_SAVED.includes(e.status) || e.code === 'PENDING_STORAGE') {
              setErrors(e.fields ?? (e.code === 'REFERENCE_USED' ? { reference: e.message } : {}));
              setMessage(e.fields ? '' : e.message);
              return;
            }
            // It may have been saved: the loan screen now offers "Check the last payment".
            onClose();
          },
        },
      ),
    );

  return (
    <BottomSheet
      visible={visible}
      onClose={saving ? () => undefined : onClose}
      title={`Collect · ${loan.customer.name}`}
      meta={loan.loanNo}
      footer={
        <>
          {message ? <AppText variant="xs" tone="danger" bold align="center">{message}</AppText> : null}
          {blocker ? <AppText variant="xs" tone="muted" align="center">{blocker}</AppText> : null}
          <AppButton size="lg" icon="receipt" title={`Save ${value > 0 ? formatMoney(value) : 'the payment'}`} disabled={!!blocker || saving} loading={saving} onPress={save} />
        </>
      }>
      <AppText variant="sm" tone="muted">
        {[loan.overdue ? `${formatMoney(loan.overdue)} overdue` : null, loan.dueToday ? `${formatMoney(loan.dueToday)} due today` : null].filter(Boolean).join(' + ') ||
          (loan.next ? `Next instalment ${formatMoney(loan.next.amount)}` : '')}
      </AppText>
      <AppTextInput
        title="Amount received"
        required
        prefix="₹"
        keyboardType="decimal-pad"
        maxLength={9}
        value={amount}
        onChangeText={t => edit('amount', () => setAmount(cleanAmount(t)))}
        isError={tooMuch || !!errors.amount}
        errorMessage={errors.amount || `At most ${formatMoney(loan.most)} now: what is due and the next instalment`}
      />
      <View style={s.block}>
        <AppText variant="sm" style={s.label}>Payment mode</AppText>
        <SegmentedControl options={loan.modes} value={mode} onChange={v => edit('mode', () => setMode(v as PayModeCode))} />
      </View>
      {cash ? (
        <View style={s.block}>
          <AppText variant="sm" style={s.label}>Count the notes</AppText>
          <DenominationGrid counts={counts} onChange={c => edit('denominations', () => setCounts(c))} notes={loan.notes} />
          <View style={s.hint}>
            <AppIcon name={matches && value > 0 ? 'checkCircle' : 'info'} size={16} color={matches && value > 0 ? themeColor.tone.success.fg : themeColor.textMuted} />
            <AppText variant="xs" bold tone={errors.denominations ? 'danger' : matches && value > 0 ? 'success' : 'muted'}>
              {errors.denominations || (matches && value > 0 ? `${formatMoney(counted)} · matches the amount` : `Counted ${formatMoney(counted)} of ${formatMoney(value)}`)}
            </AppText>
          </View>
        </View>
      ) : (
        <AppTextInput
          title="UPI reference no. (UTR)"
          required
          placeholder="12 digits from the UPI app"
          keyboardType="number-pad"
          maxLength={12}
          value={reference}
          onChangeText={t => edit('reference', () => setReference(t.replace(/\D/g, '')))}
          isError={!!errors.reference}
          errorMessage={errors.reference}
        />
      )}
      <View style={s.block}>
        <AppText variant="sm" style={s.label}>Paid by</AppText>
        <ChipGroup options={loan.paidByOptions} value={paidBy} onChange={setPaidBy} />
      </View>
      <AppText variant="xs" tone="muted" style={s.block}>The customer gets an SMS with the receipt.</AppText>
    </BottomSheet>
  );
};

export default PaymentSheet;
