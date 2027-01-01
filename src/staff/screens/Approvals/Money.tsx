import React, { useState } from 'react';
import { AppButton, AppText, AppTextInput, BottomSheet, Card, ChipGroup, StatusChip, Toggle } from '../../../common/components';
import { formatMoney } from '../../../common/utils/format';
import { useOpenFile } from '../../../common/utils/hooks/useOpenFile';
import { useToast } from '../../../common/utils/provider/toastProvider';
import { ENDPOINTS } from '../../../reduxSaga/Config';
import { useAppSelector } from '../../../reduxSaga/Store';
import { useMenu, useRead, useSave, useSaving } from '../../api';
import { agoWord, many, sum } from '../../data/time';
import { AutopayToSettle, SettleAutopayBody } from '../../../reduxSaga/TypeRequest/branch';
import { Empty, Foot, Lines, List, Load, OnlyLook, Page, PersonRow, Reason, Row, SheetBody, Title, Top, Way, layout, whole } from '../../kit';
import { useStaffNav } from '../../nav';

// The money that waits for the branch: the collection of one group (123, 124), one cash deposit (126, 127), today's Autopay (128 to 130).

const RECEIPT: Record<string, { label: string; tone: 'warning' | 'info' | 'success' | 'danger' | 'neutral' }> = {
  NOT_PAID: { label: 'Not paid', tone: 'danger' }, TO_CHECK: { label: 'To check', tone: 'warning' }, TO_APPROVE: { label: 'To approve', tone: 'info' }, APPROVED: { label: 'Approved', tone: 'success' },
};

/**
 * The money of one group that waits for the branch. Who took it does not check it, who checked it does not approve it:
 * `checkIds` filled = "Mark as checked", `approveIds` filled = "Approve", both empty = only to look at.
 */
export const Collection: React.FC<{ route: { params: { groupId: number } } }> = ({ route }) => {
  const nav = useStaffNav();
  const toast = useToast();
  const save = useSave();
  const saving = useSaving('saveWeekStep');
  const { groupId } = route.params;
  const read = useRead('fetchWeek');
  const g = read.data?.groups.find(x => x.groupId === groupId);
  const short = sum(g?.cash ?? [], c => c.short);
  const step = (name: 'CHECK' | 'APPROVE', receiptIds: number[], text: string) => () => save('saveWeekStep', { groupId, step: name, receiptIds }, {
    done: () => { toast.show(text); nav.back(); },
    refused: read.reload, // the receipts changed meanwhile: the list is read again
  });
  return (
    <Page
      title={g?.name ?? 'Collection'}
      sub={g ? `Collection, ${g.center ?? ''}` : undefined}
      onRefresh={read.reload}
      refreshing={read.loading && !!read.data}
      footer={!g ? undefined
        : g.checkIds.length ? <Foot note={short > 0 ? `${g.cash.find(c => c.short > 0)?.officer.name ?? 'The agent'} has to deposit ${formatMoney(short)} first` : 'Then the Branch Manager approves it'} actions={[{ label: 'Mark as checked', icon: 'check', disabled: short > 0, loading: saving, onPress: step('CHECK', g.checkIds, 'Collection checked') }]} />
          : g.approveIds.length ? <Foot actions={[{ label: `Approve ${formatMoney(g.toApprove.amount)}`, icon: 'stamp', loading: saving, onPress: step('APPROVE', g.approveIds, `Collection of ${formatMoney(g.toApprove.amount)} approved`) }]} />
            : undefined}>
      <Load detail read={read}>
        {() => (!g ? <Empty good>Nothing of this group waits for the branch.</Empty> : (
          <>
            <Card>
              <Way of={[{ label: 'Expected this week', value: whole(g.expected) }, { label: 'To check', value: whole(g.toCheck.amount), sub: many(g.toCheck.count, 'receipt') }, { label: 'To approve', value: whole(g.toApprove.amount), sub: many(g.toApprove.count, 'receipt') }]} />
            </Card>
            {g.noChecker ? <OnlyLook>Nobody of this branch may check collections: the Branch Manager approves them directly.</OnlyLook> : null}
            {g.cash.map(c => (
              <Lines key={c.officer.id} of={[[`Cash of ${c.officer.name}`, formatMoney(c.needed)], ['Counted at the branch', formatMoney(c.counted)], ['Deposited, to verify', formatMoney(c.toVerify)], ['Not handed in yet', formatMoney(c.short), c.short > 0 ? 'danger' : undefined]]} />
            ))}
            <Title right={many(g.members.length, 'member')}>Members</Title>
            {g.members.map(m => (
              <Card key={m.loanId} style={layout.field}>
                <PersonRow name={m.name} lines={[m.overdue ? null : `Due now ${formatMoney(m.dueNow)}`]} badLine={m.overdue > 0 && `${formatMoney(m.overdue)} overdue`} right={<StatusChip size="sm" keepCase tone={(RECEIPT[m.status] ?? RECEIPT.NOT_PAID).tone} label={RECEIPT[m.status]?.label ?? m.status} />} onPress={() => nav.loanCard(m.loanId)} chevron={false} />
                {m.receipts.map(r => (
                  <Row key={r.id} icon={r.mode === 'CASH' ? 'banknote' : 'smartphone'} tone={r.status === 'PENDING' ? 'warning' : 'info'} title={`${formatMoney(r.amount)} · ${r.mode === 'CASH' ? 'Cash' : r.mode}`} subtitle={[r.receiptNo, r.reference, r.collectedBy?.name, agoWord(r.collectedAt)].filter(Boolean).join(' · ')} right={<AppText variant="caption" tone="muted">{r.status === 'PENDING' ? 'To check' : r.checkedBy ? `Checked, ${r.checkedBy.name.split(' ')[0]}` : r.status}</AppText>} />
                ))}
              </Card>
            ))}
          </>
        ))}
      </Load>
    </Page>
  );
};

const NOTES = ['500', '200', '100', '50', '20', '10'];
/** One cash deposit of an agent: count it, then verify or reject it. The button is the server's `canCheck`. */
export const Deposit: React.FC<{ route: { params: { id: number } } }> = ({ route }) => {
  const nav = useStaffNav();
  const toast = useToast();
  const save = useSave();
  const saving = useSaving('checkDeposit');
  const { open: openFile, opening } = useOpenFile();
  const { id } = route.params;
  const [sheet, setSheet] = useState(false);
  const read = useRead('fetchDeposit', id, d => d.id === id);
  const d = read.data;
  const check = (ok: boolean, note?: string) => save('checkDeposit', { depositId: id, ok, note }, {
    done: () => { setSheet(false); toast.show(ok ? 'Deposit verified' : 'Deposit rejected'); nav.back(); },
    refused: () => { setSheet(false); read.reload(); },
  });
  return (
    <Page
      title="Cash deposit"
      sub={d?.depositNo}
      onRefresh={read.reload}
      refreshing={read.loading && !!d}
      footer={d?.canCheck ? (
        <Foot
          note={d.to === 'BANK' ? 'Compare it with the bank statement' : 'Count the cash before you verify'}
          actions={[{ label: 'Reject', variant: 'secondary', disabled: saving, onPress: () => setSheet(true) }, { label: `Verify ${formatMoney(d.amount)}`, icon: 'check', loading: saving, onPress: () => check(true) }]}
        />
      ) : undefined}>
      <Load detail read={read}>
        {dep => {
          const notes = dep.denominations ?? {};
          return (
            <>
              <Top label={`${dep.officer.name} ${dep.to === 'BANK' ? 'deposited in the bank' : 'deposited in the branch'}`} sum={formatMoney(dep.amount)} sub={agoWord(dep.depositedAt)} />
              {dep.status !== 'PENDING' ? <OnlyLook>{`${dep.status === 'VERIFIED' ? 'Verified' : 'Rejected'}${dep.checkedBy ? ` by ${dep.checkedBy}` : ''}${dep.checkedAt ? `, ${agoWord(dep.checkedAt)}` : ''}${dep.note ? `: ${dep.note}` : ''}`}</OnlyLook> : null}
              <Lines of={[
                ['Deposited to', dep.to === 'BANK' ? 'Bank' : dep.receivedBy ? `Cashier, ${dep.receivedBy.name}` : 'Branch cashier'], ['Slip number', dep.reference],
                ['Cash before', formatMoney(dep.cashBefore)], ['Left with the agent', dep.stillWithAgent != null ? formatMoney(dep.stillWithAgent) : formatMoney(dep.left)], ['Reason', dep.reason],
              ]} />
              {Object.keys(notes).length ? (
                <>
                  <Title>Notes counted by the agent</Title>
                  <Lines of={[...NOTES.filter(n => notes[n]).map((n): [string, string] => [`₹${n} notes`, String(notes[n])]), ...(notes.coins ? [['Coins', formatMoney(notes.coins)] as [string, string]] : [])]} />
                </>
              ) : null}
              {dep.hasSlip ? <AppButton variant="secondary" icon="receipt" title="Open the bank slip" loading={!!opening} onPress={() => openFile(ENDPOINTS.DEPOSIT_SLIP(dep.id), `slip-${dep.depositNo}`)} /> : null}
              {sheet ? <Reason title="Reject the deposit" text={`${dep.officer.name} has the cash again and deposits it once more.`} button="Reject the deposit" onClose={() => setSheet(false)} onSave={note => check(false, note)} /> : null}
            </>
          );
        }}
      </Load>
    </Page>
  );
};

const DEBIT: Record<string, { tone: 'info' | 'success' | 'danger'; icon: 'clock' | 'checkCircle' | 'alert'; label: string }> = {
  SENT: { tone: 'info', icon: 'clock', label: 'With the bank' }, PAID: { tone: 'success', icon: 'checkCircle', label: 'Paid' }, FAILED: { tone: 'danger', icon: 'alert', label: 'Failed at the bank' },
};
/** 161. A debit without a clear answer of the bank: what the statement shows. Who sent it does not settle it (the server refuses). */
const SettleDebit: React.FC<{ debit: AutopayToSettle; onClose: () => void; onDone: () => void }> = ({ debit, onClose, onDone }) => {
  const save = useSave();
  const saving = useSaving('settleAutopay');
  const [outcome, setOutcome] = useState<SettleAutopayBody['outcome']>('TAKEN');
  const [utr, setUtr] = useState('');
  const [amount, setAmount] = useState(String(debit.amount));
  const [note, setNote] = useState('');
  const utrOk = utr.trim().length >= 10;
  const ready = outcome === 'TAKEN' ? utrOk && Number(amount) > 0 : outcome === 'RETURNED' ? utrOk : note.trim().length >= 5;
  const body: SettleAutopayBody = outcome === 'TAKEN' ? { outcome, utr: utr.trim(), amount: Number(amount), note: note.trim() || undefined }
    : outcome === 'RETURNED' ? { outcome, utr: utr.trim(), note: note.trim() || undefined } : { outcome, note: note.trim() };
  return (
    // A no of the server (a wrong UTR, your own debit) leaves the form open with its message.
    <BottomSheet visible onClose={onClose} title={`Settle ${debit.name ?? 'the debit'}`} footer={<AppButton variant="primary" title="Save" disabled={!ready} loading={saving} onPress={() => save('settleAutopay', { debitId: debit.id, ...body }, { done: onDone })} />}>
      <SheetBody>
        <AppText variant="sm" tone="muted">{`${formatMoney(debit.amount)} was sent to the bank. Write what the statement shows.`}</AppText>
        <ChipGroup value={outcome} onChange={v => setOutcome(v as SettleAutopayBody['outcome'])} options={[{ value: 'TAKEN', label: 'The money came' }, { value: 'NOT_TAKEN', label: 'It did not come' }, { value: 'RETURNED', label: 'Sent back to the customer' }]} />
        {outcome !== 'NOT_TAKEN' ? <AppTextInput title="UTR on the statement" placeholder="UTR" required autoCapitalize="characters" maxLength={22} value={utr} onChangeText={setUtr} /> : null}
        {outcome === 'TAKEN' ? <AppTextInput title="Amount on the statement" placeholder="Amount" required keyboardType="decimal-pad" value={amount} onChangeText={setAmount} /> : null}
        <AppTextInput title="How you checked it" placeholder="How you checked it" required={outcome === 'NOT_TAKEN'} optional={outcome !== 'NOT_TAKEN'} multiline maxLength={200} value={note} onChangeText={setNote} />
      </SheetBody>
    </BottomSheet>
  );
};

/** Installments the bank takes itself: choose the debits and send them, one after the other; one that fails does not stop the rest. */
export const AutopayToday: React.FC = () => {
  const toast = useToast();
  const save = useSave();
  const saving = useSaving('sendAutopay', 'refreshAutopay');
  const { may } = useMenu();
  const me = useAppSelector(st => st.auth.user?.id);
  const read = useRead('fetchAutopay');
  const open = read.data?.items.filter(a => a.canSend) ?? [];
  const [left, setLeft] = useState<number[] | null>(null); // the loans the person took out of the batch
  const chosen = open.filter(a => !left?.includes(a.loanId));
  const [sending, setSending] = useState(false);
  const [settling, setSettling] = useState<AutopayToSettle | null>(null);
  const total = sum(chosen, a => a.amount);
  const send = () => {
    // One at a time, each with the amount the screen showed; one that fails does not stop the others.
    const list = chosen;
    let failed = 0;
    setSending(true);
    const next = (i: number) => {
      const a = list[i];
      if (a) return save('sendAutopay', { loanId: a.loanId, amount: a.amount }, { done: () => next(i + 1), quiet: () => { failed += 1; next(i + 1); return true; } });
      setSending(false);
      toast.show(failed ? `${failed} of ${list.length} could not be sent` : 'Sent. The bank answers within the day.', failed ? { tone: 'warning' } : undefined);
      return read.reload();
    };
    next(0);
  };
  return (
    <Page
      title="Autopay today"
      sub="Installments the bank takes itself"
      onRefresh={read.reload}
      refreshing={read.loading && !!read.data}
      footer={open.length && may('collections:edit') ? <Foot actions={[{ label: `Send ${many(chosen.length, 'debit')}, ${formatMoney(total)}`, icon: 'send', disabled: !chosen.length, loading: saving || sending, onPress: send }]} /> : undefined}>
      <Load detail read={read}>
        {autopay => {
          const rest = autopay.items.filter(a => !a.canSend);
          // No clear answer: the list of 128, and a late debit of today's lines.
          const late = autopay.items.filter(a => a.debit?.late).map((a): AutopayToSettle => ({ ...a.debit!, loanId: a.loanId, loanNo: a.loanNo, name: a.name, group: a.group, center: a.center }));
          const toSettle = [...(autopay.toSettle ?? []), ...late.filter(d => !autopay.toSettle?.some(x => x.id === d.id))];
          return (
            <>
              {toSettle.length > 0 ? (
                <>
                  <Title right={toSettle.length}>To settle</Title>
                  <List>
                    {toSettle.map(d => (
                      <Row
                        key={d.id}
                        icon="alert"
                        tone="warning"
                        title={d.name ?? d.loanNo ?? `Debit ${d.id}`}
                        subtitle={[`${formatMoney(d.amount)}${d.sentAt ? `, sent ${agoWord(d.sentAt)}` : ''}`, d.reason ?? 'The bank gave no clear answer', d.sentById === me ? 'You sent it: somebody else settles it' : null].filter(Boolean).join('\n')}
                        right={may('collections:edit') ? <AppButton size="sm" variant="secondary" title="Settle" disabled={d.sentById === me} onPress={() => setSettling(d)} /> : undefined}
                        chevron={false}
                      />
                    ))}
                  </List>
                </>
              ) : null}
              {settling ? <SettleDebit debit={settling} onClose={() => setSettling(null)} onDone={() => { setSettling(null); toast.show('Settled'); read.reload(); }} /> : null}
              {open.length > 0 ? (
                <>
                  <Title right={open.length}>To send</Title>
                  <Card style={layout.sheet}>
                    {open.map(a => <Toggle key={a.loanId} label={`${a.name}, ${formatMoney(a.amount)}`} description={[a.group, a.center].filter(Boolean).join(', ')} value={!left?.includes(a.loanId)} onValueChange={on => setLeft(x => (on ? (x ?? []).filter(y => y !== a.loanId) : [...(x ?? []), a.loanId]))} />)}
                  </Card>
                </>
              ) : null}
              {rest.length > 0 ? (
                <>
                  <Title right={rest.length}>Not to send now</Title>
                  <List>
                    {rest.map(a => {
                      const debit = a.debit ? DEBIT[a.debit.status] : null;
                      return (
                        <Row
                          key={a.loanId}
                          icon={debit?.icon ?? 'info'}
                          tone={debit?.tone ?? 'neutral'}
                          title={a.name}
                          subtitle={[a.why, a.debit ? `${debit?.label ?? a.debit.status}${a.debit.reason ? `: ${a.debit.reason}` : ''}` : null].filter(Boolean).join('\n') || [a.group, a.center].filter(Boolean).join(', ')}
                          right={a.debit?.status === 'SENT' && may('collections:edit')
                            ? <AppButton size="sm" variant="secondary" title="Ask the bank" disabled={saving} onPress={() => save('refreshAutopay', a.debit!.id, { done: read.reload })} />
                            : <AppText variant="sm" bold num>{formatMoney(a.debit?.amount ?? a.due)}</AppText>}
                        />
                      );
                    })}
                  </List>
                </>
              ) : null}
              {!autopay.items.length && !toSettle.length ? <Empty good>No Autopay is due today.</Empty> : null}
              {autopay.items.some(a => a.debit?.status === 'FAILED') ? <AppText variant="xs" tone="muted">The agent sees a failed debit on Home and collects it in cash or by UPI.</AppText> : null}
            </>
          );
        }}
      </Load>
    </Page>
  );
};
