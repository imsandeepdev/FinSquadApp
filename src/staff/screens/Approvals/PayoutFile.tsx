import React, { useState } from 'react';
import { View } from 'react-native';
import { AppButton, AppDatePicker, AppText, AppTextInput, BottomSheet, Card, ChipGroup, ConfirmDialog } from '../../../common/components';
import { formatINR, formatMoney } from '../../../common/utils/format';
import { useOpenFile } from '../../../common/utils/hooks/useOpenFile';
import { useToast } from '../../../common/utils/provider/toastProvider';
import { ENDPOINTS } from '../../../reduxSaga/Config';
import { fieldError, toApiDate } from '../../../reduxSaga/Helper/common/apiHelper';
import { callState } from '../../../reduxSaga/Slice/common/apiStatus';
import { useAppSelector } from '../../../reduxSaga/Store';
import { ApiError } from '../../../reduxSaga/TypeRequest/common/apiTypes';
import { BranchPayout, PaperItem } from '../../../reduxSaga/TypeRequest/branch';
import { useRead, useSave, useSaving } from '../../api';
import { agoWord, dateOf } from '../../data/time';
import { Alert, CheckRow, Foot, Lines, Load, OnlyLook, Page, Reason, SheetBody, Title, Top, Trail, layout } from '../../kit';
import { useStaffNav } from '../../nav';

const STATE: Record<string, string> = { PAPERS: 'Papers pending', READY: 'To request', REQUESTED: 'To approve', SENT: 'With the bank', CHECKING: 'With the bank', RETRY: 'Failed', PAID: 'Paid' };
/** Why this person may not approve it: `ownHand` of 112. */
const OWN: Record<string, string> = {
  REQUESTED: 'You asked for this payout, so someone else must approve it.',
  SANCTIONED: 'You approved this loan, so someone else must pay it.',
  FILED: 'You brought this customer in, so someone else must pay the loan.',
};
const STEP: Record<string, string> = { APPROVED: 'Loan approved', REQUESTED: 'Payout requested', AUTHORISED: 'Payout approved', PAID: 'Paid' };

const nameOf = (who: string | { name: string } | null | undefined) => (typeof who === 'string' ? who : who?.name ?? null);
const amountOf = (text: string) => Number(text.replace(/,/g, ''));

/**
 * The bank and the record differ (158), or a paid payout is matched with the statement (160). What is typed comes from the statement:
 * the app fills in no UTR, or the check would mean nothing. A statement that does not fit (409 RECON_MISMATCH) leaves the form open.
 */
const FromStatement: React.FC<{ kind: 'settle' | 'match'; requestId: number; onClose: () => void; onDone: (text: string) => void; onGone: () => void }> = ({ kind, requestId, onClose, onDone, onGone }) => {
  const save = useSave();
  const saving = useSaving('settlePayout', 'matchPayout');
  const [outcome, setOutcome] = useState<'PAID' | 'NOT_PAID'>('PAID');
  const [reference, setReference] = useState('');
  const [amount, setAmount] = useState('');
  const [day, setDay] = useState('');
  const [reason, setReason] = useState('');
  const paid = kind === 'match' || outcome === 'PAID';
  const figures = !paid || (amountOf(amount) > 0 && !!day);
  const ready = reference.trim().length >= 3 && figures && (kind === 'match' || reason.trim().length >= 5);
  // Somebody did it first: the file is read again. A statement that does not fit: the message, and the form stays.
  const refused = (e: ApiError) => (e.code === 'RECON_MISMATCH' || e.code === 'BANK_DISAGREES' ? undefined : onGone());
  const send = () => (kind === 'match'
    ? save('matchPayout', { requestId, bankUtr: reference.trim(), amount: amountOf(amount), valueDate: toApiDate(day) }, { done: () => onDone('Matched with the statement'), refused })
    : save('settlePayout', { requestId, outcome, reference: reference.trim(), reason: reason.trim(), ...(paid ? { amount: amountOf(amount), valueDate: toApiDate(day) } : {}) }, { done: () => onDone('Written down, a second person confirms it'), refused }));
  return (
    <BottomSheet visible onClose={onClose} title={kind === 'match' ? 'Match with the bank statement' : 'Settle the payout'} footer={<AppButton variant="primary" title={kind === 'match' ? 'Match' : 'Save'} disabled={!ready} loading={saving} onPress={send} />}>
      <SheetBody>
        <AppText variant="sm" tone="muted">{kind === 'match' ? 'Type what the bank statement shows.' : 'Write what the bank statement shows. A second person confirms it.'}</AppText>
        {kind === 'settle' ? <ChipGroup value={outcome} onChange={v => setOutcome(v as 'PAID' | 'NOT_PAID')} options={[{ value: 'PAID', label: 'The money was paid' }, { value: 'NOT_PAID', label: 'It was not paid' }]} /> : null}
        <AppTextInput title={paid ? 'UTR on the statement' : 'Letter or ticket number of the bank'} placeholder={paid ? 'UTR' : 'Number'} required autoCapitalize="characters" maxLength={40} value={reference} onChangeText={setReference} />
        {paid ? <AppTextInput title="Amount on the statement" placeholder="Amount" required keyboardType="decimal-pad" value={amount} onChangeText={setAmount} /> : null}
        {paid ? <AppDatePicker title="Value date" required value={day} maxDate={new Date()} onChange={setDay} /> : null}
        {kind === 'settle' ? <AppTextInput title="How you know" placeholder="How you know" required multiline maxLength={200} value={reason} onChangeText={setReason} /> : null}
      </SheetBody>
    </BottomSheet>
  );
};
/** What the first person wrote about a payout that differs from the bank. */
const Settlement: React.FC<{ of: NonNullable<NonNullable<BranchPayout['payout']>['settlement']> }> = ({ of: s }) => (
  <>
    <Title right={s.status}>Settlement</Title>
    <Lines of={[
      ['Outcome', s.outcome === 'PAID' ? 'The money was paid' : s.outcome === 'NOT_PAID' ? 'It was not paid' : s.outcome],
      ['Reference', s.reference], ['Amount', s.amount != null ? formatMoney(s.amount) : null], ['Value date', s.valueDate ? dateOf(s.valueDate) : null], ['How they know', s.reason],
      ['Written by', s.proposedBy ? `${s.proposedBy.name}${s.proposedAt ? `, ${agoWord(s.proposedAt)}` : ''}` : null],
      ['Confirmed by', s.confirmedBy ? `${s.confirmedBy.name}${s.confirmedAt ? `, ${agoWord(s.confirmedAt)}` : ''}` : null],
    ]} />
  </>
);

/**
 * One payout (112): what the customer gets, the checklist, who did what. Two people: who asked for it does not approve it.
 * Every button is the server's `can`. Approving sends real money: it asks once more and is sent once.
 */
export const PayoutFile: React.FC<{ route: { params: { id: number } } }> = ({ route }) => {
  const nav = useStaffNav();
  const toast = useToast();
  const save = useSave();
  const { id } = route.params;
  const [sheet, setSheet] = useState<'pay' | 'no' | 'policy' | 'settle' | 'match' | 'confirm' | null>(null);
  const [waived, setWaived] = useState<PaperItem | null>(null);
  const [policyNo, setPolicyNo] = useState('');
  const [met, setMet] = useState<PaperItem | null>(null);
  const { open: openFile, opening } = useOpenFile();
  const read = useRead('fetchPayout', id, p => p.applicationId === id);
  const busy = useSaving('requestPayout', 'approvePayout', 'rejectPayout', 'cancelPayout', 'refreshPayout', 'confirmSettlement');
  const savingPolicy = useSaving('saveInsurance');
  const policyError = useAppSelector(s => fieldError(callState(s.branch.status, 'saveInsurance').error, 'policyNo'));
  const p = read.data;
  const can = p?.can ?? {};
  const requestId = p?.payout?.id;
  // "Somebody did it first" and "the papers changed": the file is read again and shows where it stands.
  const after = (text: string, leave = true) => ({
    done: () => {
      setSheet(null);
      toast.show(text);
      if (leave) nav.back();
      else read.reload();
    },
    refused: () => {
      setSheet(null);
      read.reload();
    },
  });
  const net = p?.status.netAmount ?? p?.papers.payout?.netAmount ?? null;
  const open = p?.papers.items.filter(i => i.status !== 'done') ?? [];
  return (
    <Page
      title={p?.customer.name ?? 'Payout'}
      sub={p ? `Payout, ${p.group?.name ?? ''} · ${STATE[p.status.state] ?? p.status.state}` : undefined}
      onRefresh={read.reload}
      refreshing={read.loading && !!p}
      footer={!p ? undefined
        : can.approve && requestId ? <Foot actions={[...(can.reject ? [{ label: 'Reject', variant: 'secondary' as const, disabled: busy, onPress: () => setSheet('no') }] : []), { label: net != null ? `Pay ${formatMoney(net)}` : 'Approve the payout', icon: 'banknote', disabled: busy, onPress: () => setSheet('pay') }]} />
          : can.request ? <Foot note="A second person approves it after you" actions={[{ label: 'Request the payout', icon: 'check', loading: busy, onPress: () => save('requestPayout', id, after('Payout requested, a second person approves it')) }]} />
            : can.cancel && requestId ? <Foot note="You asked for this payout" actions={[{ label: 'Take the request back', variant: 'secondary', loading: busy, onPress: () => save('cancelPayout', requestId, after('Request taken back', false)) }]} />
              : can.refresh && requestId ? <Foot note="The bank has not answered yet" actions={[{ label: 'Ask the bank', icon: 'refresh', loading: busy, onPress: () => save('refreshPayout', requestId, after('Asked the bank', false)) }]} />
                // The record and the bank differ: the first person writes what happened (158), another one confirms it (159).
                : can.confirm && requestId && p.payout?.settlement ? <Foot note="Written by the first person: check it against the statement" actions={[{ label: 'Confirm the settlement', icon: 'check', disabled: busy, onPress: () => setSheet('confirm') }]} />
                  : can.settle && requestId ? <Foot note="The bank says something else than our record" actions={[{ label: 'Settle from the statement', icon: 'pen', onPress: () => setSheet('settle') }]} />
                    : can.match && requestId ? <Foot note="Paid: not yet matched with the bank statement" actions={[{ label: 'Match with the statement', icon: 'check', onPress: () => setSheet('match') }]} />
                      : undefined}>
      <Load detail read={read}>
        {payout => {
          const money = payout.papers.payout;
          const bank = payout.papers.bankAccount;
          return (
            <>
              <Top
                label={payout.status.state === 'PAID' ? 'Customer got' : 'Customer gets'}
                sum={net != null ? formatMoney(net) : '–'}
                sub={`of a loan of ${formatINR(payout.loanAmount)}`}
                facts={bank ? [['Into', [bank.bankName, bank.maskedNumber].filter(Boolean).join(', ')], ...(bank.nameMatchScore != null ? [['Name at the bank', `${bank.nameMatchScore}% the same`] as [string, string]] : [])] : undefined}
              />
              {payout.status.text ? <OnlyLook>{payout.status.text}</OnlyLook> : null}
              {payout.ownHand ? <OnlyLook>{OWN[payout.ownHand] ?? 'You had a hand in this loan, so someone else must approve the payout.'}</OnlyLook> : null}
              {payout.payout?.problem ? <Alert title={payout.payout.problem} text={payout.payout.status === 'Rejected' && nameOf(payout.payout.rejectedBy) ? `Sent back by ${nameOf(payout.payout.rejectedBy)}. No money left the company.` : 'No money left the company.'} /> : null}
              {payout.payout?.settlement ? <Settlement of={payout.payout.settlement} /> : null}
              {payout.payout?.matchedAt ? <OnlyLook>{`Matched with the bank statement${nameOf(payout.payout.matchedBy) ? ` by ${nameOf(payout.payout.matchedBy)}` : ''}, ${agoWord(payout.payout.matchedAt)}`}</OnlyLook> : null}
              {payout.status.utr ? <OnlyLook>{`Bank reference ${payout.status.utr}`}</OnlyLook> : null}
              {money ? (
                <>
                  <Title>Amount details</Title>
                  <Lines of={[['Loan', formatINR(money.loanAmount)], ['Fees', `− ${formatMoney(money.fees)}`], ['Paid to the customer', formatMoney(money.netAmount)], ['Installment', `${formatMoney(money.instalment)}, ${money.instalments} times`]]} />
                </>
              ) : null}
              <Title right={`${payout.papers.done} of ${payout.papers.total}`}>Checklist</Title>
              <Card style={layout.sheet}>
                {payout.papers.items.map(i => (
                  <React.Fragment key={i.key}>
                    <CheckRow ok={i.status === 'done'} open={i.status !== 'failed'} label={i.label} why={i.detail} />
                    {/* A condition of credit: the photo the agent sent (119), and "it is met" (120) for who may say so. */}
                    {i.conditionId != null && (i.evidence || ((can.accept || can.waive) && i.status !== 'done')) ? (
                      <View style={layout.three}>
                        {i.evidence ? <AppButton size="sm" variant="secondary" icon="eye" title="Open the photo" containerStyle={layout.flex} loading={!!opening} onPress={() => openFile(ENDPOINTS.BRANCH_CONDITION_FILE(id, i.conditionId!), i.evidence!.name)} /> : null}
                        {can.accept && i.status !== 'done' ? <AppButton size="sm" variant="secondary" icon="check" title="Condition is met" containerStyle={layout.flex} onPress={() => setMet(i)} /> : null}
                        {can.waive && i.status !== 'done' ? <AppButton size="sm" variant="ghost" title="Waive" containerStyle={layout.flex} onPress={() => setWaived(i)} /> : null}
                      </View>
                    ) : null}
                  </React.Fragment>
                ))}
                {can.insurance ? <AppButton size="sm" variant="secondary" icon="pen" title={payout.papers.insurance ? 'Change the policy number' : 'Enter the policy number'} onPress={() => { setPolicyNo(payout.papers.insurance?.policyNo ?? ''); setSheet('policy'); }} /> : null}
              </Card>
              {open.length && !can.request ? <AppText variant="xs" tone="muted">{open.length === 1 ? '1 paper is' : `${open.length} papers are`} still open: the agent finishes them in the app.</AppText> : null}
              <Title>Approval history</Title>
              <Trail of={payout.trail.map(t => [STEP[t.step] ?? t.step, t.by ? `${t.by}${t.at ? `, ${agoWord(t.at)}` : ''}` : 'Not yet', !!t.by])} />

              <ConfirmDialog
                visible={sheet === 'pay'}
                icon="banknote"
                title="Approve the payout?"
                message={`${net != null ? formatMoney(net) : 'The loan'} goes to ${payout.customer.name}${bank ? `, ${bank.bankName ?? ''} ${bank.maskedNumber ?? ''}` : ''}. This cannot be undone.`}
                confirmLabel="Yes, pay"
                cancelLabel="Not now"
                onCancel={() => setSheet(null)}
                onConfirm={() => {
                  setSheet(null); // closed at once: the money is sent one time
                  if (requestId) save('approvePayout', requestId, { done: r => { toast.show(r.status === 'Success' ? `${formatMoney(r.netAmount)} paid` : 'Sent to the bank'); nav.back(); }, refused: read.reload });
                }}
              />
              {sheet === 'no' && requestId ? <Reason title="Reject the payout" text="It goes back to Operations." button="Send back" onClose={() => setSheet(null)} onSave={reason => save('rejectPayout', { requestId, reason }, after('Payout sent back to Operations'))} /> : null}
              {met ? (
                <Reason
                  title="The condition is met"
                  text={`${met.label}. Write what you checked: it stays on the loan.`}
                  button="Save"
                  note
                  onClose={() => setMet(null)}
                  onSave={note => save('acceptCondition', { id, conditionId: met.conditionId!, note, ...(met.evidence ? { evidenceDocumentId: met.evidence.documentId } : {}) }, { done: () => { setMet(null); toast.show('Condition accepted'); read.reload(); }, refused: () => { setMet(null); read.reload(); } })}
                />
              ) : null}
              {waived ? (
                <Reason
                  title="Waive the condition"
                  text={`${waived.label}. The loan can be paid without it. Write why, in 10 letters or more.`}
                  button="Waive"
                  min={10}
                  onClose={() => setWaived(null)}
                  onSave={reason => save('waiveCondition', { id, conditionId: waived.conditionId!, reason }, { done: () => { setWaived(null); toast.show('Condition waived'); read.reload(); }, refused: () => { setWaived(null); read.reload(); } })}
                />
              ) : null}
              {(sheet === 'settle' || sheet === 'match') && requestId ? <FromStatement kind={sheet} requestId={requestId} onClose={() => setSheet(null)} onDone={text => { setSheet(null); toast.show(text); read.reload(); }} onGone={() => { setSheet(null); read.reload(); }} /> : null}
              <ConfirmDialog
                visible={sheet === 'confirm'}
                icon="check"
                title="Confirm the settlement?"
                message="You say that what the first person wrote is what the bank statement shows. This cannot be undone."
                confirmLabel="Yes, confirm"
                cancelLabel="Not now"
                onCancel={() => setSheet(null)}
                onConfirm={() => {
                  setSheet(null);
                  const settlementId = payout.payout?.settlement?.settlementId;
                  if (requestId && settlementId) save('confirmSettlement', { requestId, settlementId }, after('Settlement confirmed', false));
                }}
              />
              {sheet === 'policy' ? (
                <BottomSheet visible onClose={() => setSheet(null)} title="Insurance policy" footer={<AppButton variant="primary" title="Save" disabled={policyNo.trim().length < 5} loading={savingPolicy} onPress={() => save('saveInsurance', { id, policyNo: policyNo.trim() }, { ...after('Policy number saved', false), quiet: e => !!e.fields })} />}>
                  <SheetBody><AppTextInput title="Policy number" required maxLength={40} autoCapitalize="characters" value={policyNo} onChangeText={setPolicyNo} isError={!!policyError} errorMessage={policyError} /></SheetBody>
                </BottomSheet>
              ) : null}
            </>
          );
        }}
      </Load>
    </Page>
  );
};
