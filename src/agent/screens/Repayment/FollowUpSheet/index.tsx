import React, { useEffect, useState } from 'react';
import { View } from 'react-native';
import { AppButton, AppDatePicker, AppText, AppTextInput, BottomSheet, Callout, ChipGroup, SegmentedControl } from '../../../../common/components';
import { useTheme } from '../../../../common/utils/provider/themeProvider';
import { cleanAmount, formatMoney, paise } from '../../../../common/utils/format';
import { isSessionError, toApiDate } from '../../../../reduxSaga/Helper/common/apiHelper';
import { nothingSaved, promiseWindow } from '../../../../reduxSaga/Helper/collect/collectHelper';
import { collectRequests } from '../../../../reduxSaga/Slice/collect/collectSlice';
import { ApiError } from '../../../../reduxSaga/TypeRequest/common/apiTypes';
import { Followup, FollowupKind, LoanAccount } from '../../../../reduxSaga/TypeRequest/collect';
import { useCollectApi } from '../../useStageApi';
import { getStyles } from '../CollectPayment/styles';

const NOTE_MAX = 500;

interface Props {
  visible: boolean;
  /** `why`: nothing is due any more, or the save may have gone through (the loan screen reads the loan again). */
  onClose: (why?: string) => void;
  loan: LoanAccount;
  /** CALL after the dialer, VISIT from "Record". */
  kind: FollowupKind;
  onSaved: (followup: Followup, repeated: boolean) => void;
}

/**
 * Record a call or a visit (73): the outcome from the loan's `followupKinds`; an outcome that reached the customer needs a note or a
 * promise (the rules of 61: from tomorrow, within promiseDays, at most dueNow). Takes no money. An entry without an answer stays on
 * the phone: the sheet then opens locked on it and sends the same one again.
 */
const FollowUpSheet: React.FC<Props> = ({ visible, onClose, loan, kind: startKind, onSaved }) => {
  const { theme: { themeColor } } = useTheme();
  const s = getStyles(themeColor);
  const { dispatch, collect, call } = useCollectApi();
  const pending = collect.loan?.loanId === loan.loanId ? collect.pendingFollowup : null;
  const saving = call('followup').loading || call('checkFollowup').loading;
  const kinds = loan.followupKinds ?? [];
  const [kind, setKind] = useState<FollowupKind>(startKind);
  const [outcome, setOutcome] = useState('');
  const [note, setNote] = useState('');
  const [reason, setReason] = useState('');
  const [date, setDate] = useState('');
  const [amount, setAmount] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState('');

  useEffect(() => {
    if (!visible) return;
    setKind(startKind);
    setOutcome('');
    setNote('');
    setReason('');
    setDate('');
    setAmount('');
    setErrors({});
    setMessage('');
    // Filled once per opening.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible]);

  const outcomes = kinds.find(k => k.value === kind)?.outcomes ?? [];
  const reached = !!outcomes.find(o => o.value === outcome)?.reached;
  const promised = Number(amount) || 0;
  const days = promiseWindow(loan.promiseDays ?? 30);
  const withPromise = reached && (!!reason || !!date);
  const blocker =
    !outcome ? 'Choose what happened'
    : reached && !note.trim() && !withPromise ? 'Write what the customer said, or add a promise'
    : withPromise && !reason ? 'Choose why the money is late'
    : withPromise && !date ? 'Choose the day the customer pays'
    : withPromise && paise(promised) > paise(loan.dueNow) ? `At most ${formatMoney(loan.dueNow)} can be promised`
    : undefined;

  const edit = (key: string, set: () => void) => {
    set();
    setMessage('');
    setErrors(e => ({ ...e, [key]: '' }));
  };
  const onError = (e: ApiError) => {
    if (isSessionError(e)) return;
    // Paid in the meantime: nothing to follow up; the screen reads the loan again.
    if (e.code === 'NOTHING_DUE') return onClose(e.message);
    if (nothingSaved(e) || e.code === 'PENDING_STORAGE') {
      setErrors(e.fields ?? {});
      setMessage(e.fields ? '' : e.message);
      return;
    }
    // It may have been saved: the entry stays on the phone and this sheet opens locked on it.
    setMessage(e.status ? e.message : 'No answer from the server. Send the same entry again.');
  };
  const callbacks = { onSuccess: (res: { followup: Followup; repeated: boolean }) => onSaved(res.followup, res.repeated), onError };
  const save = () =>
    dispatch(
      collectRequests.followup(
        {
          loanId: loan.loanId,
          form: {
            kind,
            outcome,
            ...(note.trim() ? { note: note.trim() } : {}),
            ...(withPromise ? { promise: { reason, date: toApiDate(date), ...(promised > 0 ? { amount: promised } : {}) } } : {}),
          },
        },
        callbacks,
      ),
    );
  const resend = () => dispatch(collectRequests.checkFollowup(loan.loanId, callbacks));
  const kindLabel = (k: string) => kinds.find(x => x.value === k)?.label ?? k;

  return (
    <BottomSheet
      visible={visible}
      onClose={saving ? () => undefined : () => onClose()}
      title={`Record a call or visit · ${loan.customer.name}`}
      meta={loan.loanNo}
      footer={
        <>
          {message ? <AppText variant="xs" tone="danger" bold align="center">{message}</AppText> : null}
          {pending ? (
            <AppButton size="lg" icon="refresh" title="Send the same entry again" loading={saving} disabled={saving} onPress={resend} />
          ) : (
            <>
              {blocker ? <AppText variant="xs" tone="muted" align="center">{blocker}</AppText> : null}
              <AppButton size="lg" icon="check" title="Save" disabled={!!blocker || saving} loading={saving} onPress={save} />
            </>
          )}
        </>
      }>
      {pending ? (
        <Callout
          tone="warning"
          icon="alert"
          title="The last entry has no answer yet"
          description={[kindLabel(pending.kind), outcomes.find(o => o.value === pending.outcome)?.label ?? pending.outcome, pending.note, pending.promise ? `Promise for ${pending.promise.date}` : null].filter(Boolean).join(' · ')}
        />
      ) : (
        <>
          <AppText variant="sm" tone="muted">{`Due now ${formatMoney(loan.dueNow)} · takes no money`}</AppText>
          <View style={s.block}>
            <SegmentedControl options={kinds.map(k => ({ value: k.value, label: k.label }))} value={kind} onChange={v => edit('kind', () => { setKind(v as FollowupKind); setOutcome(''); })} />
          </View>
          <View style={s.block}>
            <AppText variant="sm" style={s.label}>What happened?</AppText>
            <ChipGroup options={outcomes.map(o => ({ value: o.value, label: o.label }))} value={outcome} onChange={v => edit('outcome', () => setOutcome(v))} />
            {errors.outcome ? <AppText variant="xs" tone="danger">{errors.outcome}</AppText> : null}
          </View>
          <AppTextInput
            title="Note"
            required={reached && !withPromise}
            placeholder={reached ? 'What did the customer say?' : 'Optional'}
            multiline
            maxLength={NOTE_MAX}
            value={note}
            onChangeText={t => edit('note', () => setNote(t))}
            isError={!!errors.note}
            errorMessage={errors.note}
          />
          {reached ? (
            <View style={s.block}>
              <AppText variant="sm" bold>Promise (optional)</AppText>
              <ChipGroup options={loan.promiseReasons ?? []} value={reason} onChange={v => edit('promise.reason', () => setReason(v))} />
              {errors['promise.reason'] ? <AppText variant="xs" tone="danger">{errors['promise.reason']}</AppText> : null}
              <AppDatePicker
                title="The customer pays on"
                value={date}
                onChange={d => edit('promise.date', () => setDate(d))}
                minDate={days.min}
                maxDate={days.max}
                isError={!!errors['promise.date']}
                errorMessage={errors['promise.date']}
              />
              <AppTextInput
                title="Amount promised"
                prefix="₹"
                placeholder={`Blank = all ${formatMoney(loan.dueNow)}`}
                keyboardType="decimal-pad"
                maxLength={9}
                value={amount}
                onChangeText={t => edit('promise.amount', () => setAmount(cleanAmount(t)))}
                isError={!!errors['promise.amount'] || paise(promised) > paise(loan.dueNow)}
                errorMessage={errors['promise.amount'] || `At most ${formatMoney(loan.dueNow)}`}
              />
            </View>
          ) : null}
        </>
      )}
    </BottomSheet>
  );
};

export default FollowUpSheet;
