import React, { useEffect, useState } from 'react';
import { View } from 'react-native';
import { Callout,
  AppButton, AppDatePicker, AppIcon, AppText, AppTextInput, BottomSheet, ChipGroup, DenominationCounts, DenominationGrid, KeyValueList, SegmentedControl, denominationTotal,
} from '../../../../common/components';
import { useTheme } from '../../../../common/utils/provider/themeProvider';
import { cleanAmount, formatMoney, paise } from '../../../../common/utils/format';
import { fromApiDate, isSessionError, toApiDate } from '../../../../reduxSaga/Helper/common/apiHelper';
import { dayText, denominationsBody, noteCountOf, nothingSaved, promiseWindow } from '../../../../reduxSaga/Helper/collect/collectHelper';
import { collectRequests } from '../../../../reduxSaga/Slice/collect/collectSlice';
import { ApiError } from '../../../../reduxSaga/TypeRequest/common/apiTypes';
import { LoanAccount, LoanReceipt, PayModeCode, PayoffQuote } from '../../../../reduxSaga/TypeRequest/collect';
import { useCollectApi } from '../../useStageApi';
import { getStyles } from '../CollectPayment/styles';

interface Props {
  visible: boolean;
  /** `why`: the figures moved on (message for the loan screen, which reads them again). */
  onClose: (why?: string) => void;
  loan: LoanAccount;
  onSaved: (receipt: LoanReceipt, repeated: boolean) => void;
  /** Pay-off (68): today's quote of 67; the amount is its total and cannot be changed. */
  payoff?: PayoffQuote | null;
}

/**
 * Collect a payment (61) in cash (notes counted) or by UPI; less than dueNow needs the customer's promise (why, and the day).
 * With `payoff` it closes the loan (68) for exactly today's amount. The saga keeps the entry on the phone until the server answers.
 */
const PaymentSheet: React.FC<Props> = ({ visible, onClose, loan, onSaved, payoff }) => {
  const { theme: { themeColor } } = useTheme();
  const s = getStyles(themeColor);
  const { dispatch, call } = useCollectApi();
  const saving = call(payoff ? 'payoff' : 'pay').loading;
  const asked = payoff ? payoff.total : Math.min(loan.most, loan.dueNow || loan.next?.amount || 0);
  const [amount, setAmount] = useState('');
  const [mode, setMode] = useState<PayModeCode>('CASH');
  const [reference, setReference] = useState('');
  const [counts, setCounts] = useState<DenominationCounts>({});
  const [paidBy, setPaidBy] = useState('SELF');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState('');
  const [reason, setReason] = useState('');
  const [promiseDate, setPromiseDate] = useState('');
  const [promiseAmount, setPromiseAmount] = useState('');

  useEffect(() => {
    if (!visible) return;
    setAmount(asked ? String(asked) : '');
    setMode(loan.modes[0]?.value ?? 'CASH');
    setReference('');
    setCounts({});
    setPaidBy(loan.paidByOptions[0]?.value ?? 'SELF');
    setErrors({});
    setMessage('');
    setReason('');
    setPromiseDate('');
    setPromiseAmount('');
    // Filled once per opening: a loan that refreshes below must not wipe what was typed.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible]);

  const value = Number(amount) || 0;
  const counted = denominationTotal(counts);
  const cash = mode === 'CASH';
  const tooMuch = !payoff && paise(value) > paise(loan.most);
  const matches = paise(counted) === paise(value);
  // Counting notes is a panel setting (28 Dec 2026): HIDDEN = only the amount; OPTIONAL = notes that were counted must still match.
  const noteCount = noteCountOf(loan);
  const counting = cash && noteCount !== 'HIDDEN';
  const sendNotes = counting && (noteCount === 'REQUIRED' || counted > 0);
  // Less than what is due now: the rest stays due, and the customer says why and when it comes (22 Dec 2026).
  const staysDue = !payoff && value > 0 && paise(value) < paise(loan.dueNow) ? (paise(loan.dueNow) - paise(value)) / 100 : 0;
  const promised = Number(promiseAmount) || 0;
  const promiseDays = promiseWindow(loan.promiseDays ?? 30);
  const blocker =
    value <= 0 ? 'Enter the amount'
    : tooMuch ? `At most ${formatMoney(loan.most)} now`
    : staysDue && !reason ? 'Choose why the rest is not paid'
    : staysDue && !promiseDate ? 'Choose the day the customer pays the rest'
    : staysDue && paise(promised) > paise(staysDue) ? `At most ${formatMoney(staysDue)} can be promised`
    : sendNotes && !matches ? 'Count the notes to match the amount'
    : !cash && reference.length !== 12 ? 'Enter the 12-digit UPI reference'
    : undefined;

  const edit = (key: string, set: () => void) => {
    set();
    setMessage('');
    setErrors(e => ({ ...e, [key]: '' }));
  };

  const onError = (e: ApiError) => {
    if (isSessionError(e)) return;
    // The amount or the loan moved on (another day, an Autopay at the bank): the screen reads them again, this sheet closes.
    if (['PAYOFF_AMOUNT_CHANGED', 'AUTOPAY_IN_PROGRESS', 'LOAN_NOT_COLLECTABLE'].includes(e.code)) {
      onClose(e.message);
      return;
    }
    // Nothing was saved: the form stays with the message at its field.
    if (nothingSaved(e) || e.code === 'PENDING_STORAGE') {
      setErrors(e.fields ?? (e.code === 'REFERENCE_USED' ? { reference: e.message } : {}));
      setMessage(e.fields ? '' : e.message);
      // The last payment still waits for the branch: what can be taken now (`most`) is read again (60).
      if (e.code === 'PAYMENT_WAITING') dispatch(collectRequests.fetchLoan(loan.loanId));
      return;
    }
    // It may have been saved: the loan screen now offers "Check the last payment". 403 / 429 / 5xx keep the server's message.
    onClose(e.status ? e.message : undefined);
  };
  const callbacks = { onSuccess: (res: { receipt: LoanReceipt; repeated: boolean }) => onSaved(res.receipt, res.repeated), onError };
  const money = { amount: value, mode, paidBy, ...(sendNotes ? { denominations: denominationsBody(counts) } : cash ? {} : { reference }) };
  const save = () =>
    payoff
      ? dispatch(collectRequests.payoff({ loanId: loan.loanId, form: money }, callbacks))
      : dispatch(
          collectRequests.pay(
            {
              loanId: loan.loanId,
              form: {
                ...money,
                ...(staysDue ? { promise: { reason, date: toApiDate(promiseDate), ...(promised > 0 ? { amount: promised } : {}) } } : {}),
              },
            },
            callbacks,
          ),
        );

  return (
    <BottomSheet
      visible={visible}
      onClose={saving ? () => undefined : () => onClose()}
      title={`${payoff ? 'Pay off' : 'Collect'} · ${loan.customer.name}`}
      meta={loan.loanNo}
      footer={
        <>
          {message ? <AppText variant="xs" tone="danger" bold align="center">{message}</AppText> : null}
          {blocker ? <AppText variant="xs" tone="muted" align="center">{blocker}</AppText> : null}
          <AppButton
            size="lg"
            icon="receipt"
            title={payoff ? `Take ${formatMoney(payoff.total)} and close the loan` : `Save ${value > 0 ? formatMoney(value) : 'the payment'}`}
            disabled={!!blocker || saving}
            loading={saving}
            onPress={save}
          />
        </>
      }>
      {payoff ? (
        <KeyValueList
          divided
          items={[
            { label: 'Principal left', value: formatMoney(payoff.principal) },
            { label: 'Interest up to today', value: formatMoney(payoff.interest) },
            ...(payoff.dueNow > 0 ? [{ label: 'Of it, due up to today', value: formatMoney(payoff.dueNow) }] : []),
            { label: 'Charge for paying early', value: formatMoney(payoff.charges) },
            { label: 'Interest waived', value: formatMoney(payoff.interestWaived) },
            { label: 'Total to take', value: formatMoney(payoff.total), bold: true },
          ]}
        />
      ) : null}
      {payoff && loan.returnableUntil ? (
        <Callout
          tone="warning"
          icon="alert"
          title="The customer may still return this loan"
          description={`Until ${dayText(loan.returnableUntil)} the customer can return it through Operations and get the refundable fees back. A pay-off does not return the fees: say so first.`}
        />
      ) : null}
      {payoff ? (
        <AppText variant="xs" tone="muted">
          {`Valid only today, ${fromApiDate(payoff.asOf)}.${payoff.autopayCancelled ? ' The Autopay is cancelled first.' : ''}`}
        </AppText>
      ) : null}
      <AppText variant="sm" tone="muted">
        {payoff ? '' : [loan.overdue ? `${formatMoney(loan.overdue)} overdue` : null, loan.dueToday ? `${formatMoney(loan.dueToday)} due today` : null].filter(Boolean).join(' + ') ||
          (loan.next ? `Next installment ${formatMoney(loan.next.amount)}` : '')}
      </AppText>
      <AppTextInput
        title="Amount received"
        required
        prefix="₹"
        keyboardType="decimal-pad"
        maxLength={9}
        value={amount}
        onChangeText={t => edit('amount', () => setAmount(cleanAmount(t)))}
        locked={!!payoff}
        isError={tooMuch || !!errors.amount}
        errorMessage={errors.amount || `At most ${formatMoney(loan.most)} now: what is due and the next installment`}
      />
      {staysDue ? (
        <View style={s.block}>
          <AppText variant="sm" bold tone="danger">{`Stays due ${formatMoney(staysDue)}`}</AppText>
          <AppText variant="sm" style={s.label}>Why is the rest not paid?</AppText>
          <ChipGroup options={loan.promiseReasons ?? []} value={reason} onChange={v => edit('promise.reason', () => setReason(v))} />
          {errors['promise.reason'] ? <AppText variant="xs" tone="danger">{errors['promise.reason']}</AppText> : null}
          <AppDatePicker
            title="The customer pays the rest on"
            required
            value={promiseDate}
            onChange={d => edit('promise.date', () => setPromiseDate(d))}
            minDate={promiseDays.min}
            maxDate={promiseDays.max}
            isError={!!errors['promise.date']}
            errorMessage={errors['promise.date']}
          />
          <AppTextInput
            title="Amount promised"
            prefix="₹"
            placeholder={`Blank = all ${formatMoney(staysDue)}`}
            keyboardType="decimal-pad"
            maxLength={9}
            value={promiseAmount}
            onChangeText={t => edit('promise.amount', () => setPromiseAmount(cleanAmount(t)))}
            isError={!!errors['promise.amount'] || paise(promised) > paise(staysDue)}
            errorMessage={errors['promise.amount'] || `At most ${formatMoney(staysDue)}`}
          />
        </View>
      ) : null}
      <View style={s.block}>
        <AppText variant="sm" style={s.label}>Payment mode</AppText>
        <SegmentedControl options={loan.modes} value={mode} onChange={v => edit('mode', () => setMode(v as PayModeCode))} />
      </View>
      {counting ? (
        <View style={s.block}>
          <AppText variant="sm" style={s.label}>{noteCount === 'OPTIONAL' ? 'Count the notes (optional)' : 'Count the notes'}</AppText>
          <DenominationGrid counts={counts} onChange={c => edit('denominations', () => setCounts(c))} notes={loan.notes} />
          <View style={s.hint}>
            <AppIcon name={matches && value > 0 ? 'checkCircle' : 'info'} size={16} color={matches && value > 0 ? themeColor.tone.success.fg : themeColor.textMuted} />
            <AppText variant="xs" bold tone={errors.denominations ? 'danger' : matches && value > 0 ? 'success' : 'muted'}>
              {errors.denominations || (matches && value > 0 ? `${formatMoney(counted)} · matches the amount` : `Counted ${formatMoney(counted)} of ${formatMoney(value)}`)}
            </AppText>
          </View>
        </View>
      ) : cash ? null : (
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
