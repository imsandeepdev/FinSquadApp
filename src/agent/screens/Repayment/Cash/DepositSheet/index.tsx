import React, { useEffect, useState } from 'react';
import { View } from 'react-native';
import {
  AppButton, AppDropdown, AppIcon, AppText, AppTextInput, BottomSheet, Callout, DenominationCounts, DenominationGrid, DocUploadSheet, SegmentedControl,
  denominationTotal,
} from '../../../../../common/components';
import { useTheme } from '../../../../../common/utils/provider/themeProvider';
import { formatMoney, paise } from '../../../../../common/utils/format';
import { isSessionError } from '../../../../../reduxSaga/Helper/common/apiHelper';
import { NOTHING_SAVED, denominationsBody, noteCountOf } from '../../../../../reduxSaga/Helper/collect/collectHelper';
import { toUploadFile } from '../../../../../reduxSaga/Helper/onboarding/onboardingHelper';
import { collectRequests } from '../../../../../reduxSaga/Slice/collect/collectSlice';
import { UploadFile } from '../../../../../reduxSaga/TypeRequest/common/apiTypes';
import { Cash, Deposit, DepositTo } from '../../../../../reduxSaga/TypeRequest/collect';
import { useCollectApi } from '../../../useStageApi';
import { getStyles } from '../../CollectPayment/styles';

interface Props {
  visible: boolean;
  /** why: a message to show after closing (the server's, when the deposit may have been saved). */
  onClose: (why?: string) => void;
  cash: Cash;
  /** A deposit the server refused after a check (its slip photo was missing): its entries fill the form. */
  initial?: { counts: DenominationCounts; amount?: number; to: DepositTo; receivedBy?: number; reference?: string; reason?: string; error?: string } | null;
  onSaved: (deposit: Deposit, repeated: boolean) => void;
}

const REFERENCE_RE = /^[A-Za-z0-9/-]{3,40}$/;
const MAX_SLIP_BYTES = 5 * 1024 * 1024;

/**
 * Deposit the cash (65). By `cash.noteCount` (28 Dec 2026): HIDDEN asks only the amount, filled with the cash in hand; OPTIONAL adds
 * the notes, which may stay empty; REQUIRED counts the notes and their sum is the amount. Then: say who took it or add the bank slip, and why when some of it stays in hand. */
const DepositSheet: React.FC<Props> = ({ visible, onClose, cash, initial, onSaved }) => {
  const { theme: { themeColor } } = useTheme();
  const s = getStyles(themeColor);
  const { dispatch, call } = useCollectApi();
  const saving = call('deposit').loading;
  const [counts, setCounts] = useState<DenominationCounts>({});
  const [amount, setAmount] = useState('');
  const [to, setTo] = useState<DepositTo>('CASHIER');
  const [receivedBy, setReceivedBy] = useState('');
  const [reference, setReference] = useState('');
  const [slip, setSlip] = useState<UploadFile | null>(null);
  const [reason, setReason] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState('');
  const [picking, setPicking] = useState(false);

  useEffect(() => {
    if (!visible) return;
    setCounts(initial?.counts ?? {});
    setAmount(String(initial?.amount ?? (cash.cashInHand > 0 ? cash.cashInHand : '')));
    setTo(initial?.to ?? (cash.cashiers.length ? cash.depositTo[0]?.value ?? 'CASHIER' : 'BANK'));
    setReceivedBy(initial?.receivedBy ? String(initial.receivedBy) : cash.cashiers.length === 1 ? String(cash.cashiers[0].id) : '');
    setReference(initial?.reference ?? '');
    setSlip(null);
    setReason(initial?.reason ?? '');
    setErrors({});
    setMessage(initial?.error ?? '');
    // Filled once per opening: the counted notes must not be lost when the cash refreshes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible]);

  const counted = denominationTotal(counts);
  const noteCount = noteCountOf(cash);
  const byNotes = noteCount === 'REQUIRED';
  const sendNotes = byNotes || (noteCount === 'OPTIONAL' && counted > 0);
  const deposited = byNotes ? counted : Number(amount) || 0;
  const diff = paise(cash.cashInHand) - paise(deposited);
  const bank = to === 'BANK';
  const noCashier = !bank && !cash.cashiers.length;
  const reasonLength = reason.trim().length;
  const blocker =
    deposited <= 0 ? (byNotes ? 'Count the notes' : 'Enter the amount')
    : sendNotes && paise(counted) !== paise(deposited) ? 'The notes must add up to the amount'
    : diff < 0 ? `More than the ${formatMoney(cash.cashInHand)} of your receipts`
    : noCashier ? 'Choose the bank: nobody at the branch takes cash now'
    : !bank && !receivedBy ? 'Choose who took the cash'
    : bank && !REFERENCE_RE.test(reference.trim()) ? 'Enter the number on the bank slip'
    : bank && !slip ? 'Take a photo of the bank slip'
    : diff > 0 && (reasonLength < 5 || reasonLength > 200) ? 'Say why some cash stays with you (5 to 200 letters)'
    : undefined;

  const edit = (key: string, set: () => void) => {
    set();
    setMessage('');
    setErrors(e => ({ ...e, [key]: '' }));
  };

  const save = () =>
    dispatch(
      collectRequests.deposit(
        {
          ...(byNotes ? {} : { amount: deposited }),
          ...(sendNotes ? { denominations: denominationsBody(counts) } : {}),
          to,
          ...(bank ? { reference: reference.trim(), file: slip ?? undefined } : { receivedBy: Number(receivedBy) }),
          ...(diff > 0 ? { reason: reason.trim() } : {}),
        },
        {
          onSuccess: res => onSaved(res.deposit, res.repeated),
          onError: e => {
            if (isSessionError(e)) return;
            // Nothing was saved: the sheet stays open with the counted notes.
            if (NOTHING_SAVED.includes(e.status) || e.code === 'PENDING_STORAGE') {
              setErrors(e.fields ?? (e.code.startsWith('FILE_') ? { file: e.message } : {}));
              setMessage(e.fields || e.code.startsWith('FILE_') ? '' : e.message);
              return;
            }
            // It may have been saved: "Check the last deposit" now shows. 403 / 429 / 5xx keep the server's message.
            onClose(e.status ? e.message : undefined);
          },
        },
      ),
    );

  const line =
    errors.denominations ? { tone: 'danger' as const, text: errors.denominations }
    : !byNotes ? (paise(counted) === paise(deposited) ? { tone: 'success' as const, text: `${formatMoney(counted)} · matches the amount` } : { tone: 'danger' as const, text: `Counted ${formatMoney(counted)} of ${formatMoney(deposited)}` })
    : counted <= 0 ? { tone: 'muted' as const, text: `Count the notes · ${formatMoney(cash.cashInHand)} in hand` }
    : diff === 0 ? { tone: 'success' as const, text: `${formatMoney(counted)} · Matches` }
    : diff > 0 ? { tone: 'warning' as const, text: `${formatMoney(counted)} · ${formatMoney(diff / 100)} stays with you` }
    : { tone: 'danger' as const, text: `${formatMoney(counted)} · ${formatMoney(-diff / 100)} too much` };

  return (
    <>
      <BottomSheet
        visible={visible}
        onClose={saving ? () => undefined : () => onClose()}
        title="Deposit cash"
        meta={`${formatMoney(cash.cashInHand)} in hand`}
        footer={
          <>
            {message ? <AppText variant="xs" tone="danger" bold align="center">{message}</AppText> : null}
            {blocker ? <AppText variant="xs" tone="muted" align="center">{blocker}</AppText> : null}
            <AppButton size="lg" icon="check" title={deposited > 0 ? `Deposit ${formatMoney(deposited)}` : 'Deposit'} disabled={!!blocker || saving} loading={saving} onPress={save} />
          </>
        }>
        {byNotes ? null : (
          <AppTextInput
            title="Amount"
            required
            prefix="₹"
            keyboardType="decimal-pad"
            value={amount}
            onChangeText={t => edit('amount', () => setAmount(t.replace(/[^0-9.]/g, '')))}
            isError={!!errors.amount}
            errorMessage={errors.amount}
          />
        )}
        {noteCount === 'HIDDEN' ? null : (
          <>
            {byNotes ? null : <AppText variant="sm" style={s.label}>Count the notes (optional)</AppText>}
            <DenominationGrid counts={counts} onChange={c => edit('denominations', () => setCounts(c))} notes={cash.notes} />
            {byNotes || counted > 0 || errors.denominations ? (
              <View style={[s.hint, { marginTop: 8 }]}>
                <AppIcon name={line.tone === 'success' ? 'checkCircle' : 'info'} size={16} color={line.tone === 'muted' ? themeColor.textMuted : themeColor.tone[line.tone].fg} />
                <AppText variant="xs" bold tone={line.tone}>{line.text}</AppText>
              </View>
            ) : null}
          </>
        )}
        <View style={s.block}>
          <AppText variant="sm" style={s.label}>Deposit to</AppText>
          <SegmentedControl options={cash.depositTo} value={to} onChange={v => edit('to', () => setTo(v as DepositTo))} />
        </View>
        {noCashier ? <Callout tone="warning" icon="alert" description="Nobody at your branch can take cash in the app now. Deposit it in the bank." /> : null}
        {!bank && !noCashier ? (
          <AppDropdown
            title="Who took the cash?"
            placeholder="Choose"
            value={receivedBy}
            options={cash.cashiers.map(c => ({ label: [c.name, c.role].filter(Boolean).join(' · '), value: String(c.id) }))}
            onSelect={v => edit('receivedBy', () => setReceivedBy(v))}
            isError={!!errors.receivedBy}
            errorMessage={errors.receivedBy}
          />
        ) : null}
        {bank ? (
          <>
            <AppTextInput
              title="Number on the bank slip"
              required
              placeholder="3 to 40 letters or digits"
              autoCapitalize="characters"
              maxLength={40}
              value={reference}
              onChangeText={t => edit('reference', () => setReference(t.replace(/[^A-Za-z0-9/-]/g, '')))}
              isError={!!errors.reference}
              errorMessage={errors.reference}
            />
            <View style={s.block}>
              <AppButton variant="secondary" icon={slip ? 'check' : 'camera'} title={slip ? 'Slip photo added · change' : 'Photo of the slip'} onPress={() => setPicking(true)} />
              {errors.file ? <AppText variant="xs" tone="danger" bold>{errors.file}</AppText> : null}
            </View>
          </>
        ) : null}
        {diff > 0 && deposited > 0 ? (
          <AppTextInput
            title={`Why does ${formatMoney(diff / 100)} stay with you?`}
            required
            placeholder="5 to 200 letters"
            maxLength={200}
            value={reason}
            onChangeText={t => edit('reason', () => setReason(t))}
            isError={!!errors.reason}
            errorMessage={errors.reason}
          />
        ) : null}
      </BottomSheet>
      <DocUploadSheet
        visible={picking}
        onClose={() => setPicking(false)}
        docName="bank slip"
        onPicked={(uri, asset) =>
          asset.fileSize && asset.fileSize > MAX_SLIP_BYTES
            ? setErrors(e => ({ ...e, file: 'The photo can be up to 5 MB. Take it again.' }))
            : edit('file', () => setSlip(toUploadFile({ ...asset, uri }, 'slip.jpg')))
        }
      />
    </>
  );
};

export default DepositSheet;
