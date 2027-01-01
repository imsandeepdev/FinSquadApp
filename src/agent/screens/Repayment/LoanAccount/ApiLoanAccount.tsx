import React, { useCallback, useEffect, useState } from 'react';
import { View } from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import {
  ActionBar, ActionBarAction, AppButton, AppText, BottomSheet, Callout, Card, DataTable, KeyValueList, ListRow, NextStepCard, ScreenLayout, SectionCard, StatusChip,
} from '../../../../common/components';
import type { Column } from '../../../../common/components';
import { ENDPOINTS } from '../../../../reduxSaga/Config';
import { useTheme } from '../../../../common/utils/provider/themeProvider';
import { useToast } from '../../../../common/utils/provider/toastProvider';
import { formatMoney } from '../../../../common/utils/format';
import { canSaveToDownloads } from '../../../../common/utils/openFile';
import { fromApiDate, isSessionError } from '../../../../reduxSaga/Helper/common/apiHelper';
import { may } from '../../../../reduxSaga/Helper/branch/branchHelper';
import { branchRequests } from '../../../../reduxSaga/Slice/branch/branchSlice';
import { collectActions, collectRequests } from '../../../../reduxSaga/Slice/collect/collectSlice';
import { useAppSelector } from '../../../../reduxSaga/Store';
import { Reason } from '../../../../staff/kit';
import { ApiError } from '../../../../reduxSaga/TypeRequest/common/apiTypes';
import { Followup, FollowupKind, InstalmentStatus, LoanAccount, LoanInstalment, LoanReceipt, ReceiptApproval } from '../../../../reduxSaga/TypeRequest/collect';
import { MFI_ROUTES } from '../../../../common/utils/const';
import FollowUpSheet from '../FollowUpSheet';
import { STEP, TOTAL_STAGES } from '../../const';
import FileGate from '../../Onboarding/FileGate';
import { useCollectApi } from '../../useStageApi';
import { useOpenFile } from '../../../../common/utils/hooks/useOpenFile';
import { dayText } from '../../../../reduxSaga/Helper/collect/collectHelper';
import PaymentSheet from '../PaymentSheet';
import { PROMISE_TONE, promiseLabel } from '../chips';
import PendingSave from '../PendingSave';
import StatRow from '../StatRow';
import { getStyles } from './styles';

const CHIP: Record<InstalmentStatus, { label: string; tone: 'success' | 'warning' | 'danger' | 'info' | 'neutral' }> = {
  // Received, the branch has not approved it yet: ticked, but yellow.
  PENDING: { label: '✓ Pending', tone: 'warning' },
  PAID: { label: 'Paid', tone: 'success' },
  PARTIAL: { label: 'Part paid', tone: 'warning' },
  OVERDUE: { label: 'Overdue', tone: 'danger' },
  DUE: { label: 'Due today', tone: 'info' },
  UPCOMING: { label: 'Upcoming', tone: 'neutral' },
  CANCELLED: { label: 'Cancelled', tone: 'neutral' },
};
const LOAN_CHIP: Record<LoanAccount['status'], { label: string; tone: 'success' | 'danger' | 'neutral' }> = {
  ACTIVE: { label: 'Active', tone: 'success' },
  OVERDUE: { label: 'Overdue', tone: 'danger' },
  CLOSED: { label: 'Closed · fully repaid', tone: 'success' },
  REVERSED: { label: 'Payout came back', tone: 'neutral' },
};

/** "Paid off" instead of "fully repaid" for 68, "Returned" in the cooling-off. */
const CLOSED_LABEL: Record<NonNullable<LoanAccount['closedReason']>, string> = {
  REPAID: 'Closed · fully repaid',
  PAID_OFF: 'Loan paid off',
  COOLING_OFF_EXIT: 'Returned in the cooling-off',
};

const COLUMNS: Column<LoanInstalment>[] = [
  { key: 'no', title: '#', flex: 0.5 },
  { key: 'dueDate', title: 'Due', flex: 1.5, render: r => <AppText variant="xs" num>{fromApiDate(r.dueDate)}</AppText> },
  { key: 'amount', title: 'Amount', flex: 1.2, align: 'right', render: r => <AppText variant="xs" num>{formatMoney(r.amount)}</AppText> },
  { key: 'left', title: 'Left', flex: 1.2, align: 'right', render: r => <AppText variant="xs" num>{formatMoney(r.left)}</AppText> },
  { key: 'status', title: '', flex: 1.4, align: 'right', render: r => <AppText variant="xs" bold tone={r.status === 'OVERDUE' ? 'danger' : r.status === 'PAID' ? 'success' : r.status === 'PENDING' ? 'warning' : 'muted'}>{r.status === 'PAID' ? '✓ Paid' : CHIP[r.status]?.label ?? r.status}</AppText> },
];

/** Where the branch's approval stands (cash and UPI are paid only once the branch manager approved them). */
const APPROVAL_TEXT: Record<ReceiptApproval['status'], string> = {
  PENDING: 'Waiting: the collection officer checks it',
  CHECKED: 'Waiting: the branch manager approves it',
  APPROVED: 'Approved by the branch',
};

/** "For instalment 1 (30 Dec 2026), in advance" / "For instalments 1, 2". */
const coversText = (r: LoanReceipt) => {
  const c = r.covers ?? [];
  if (!c.length) return null;
  if (c.length === 1) return `For installment ${c[0].no} (${fromApiDate(c[0].date)})${c[0].advance ? ', in advance' : ''}`;
  const nos = c.length > 4 ? `${c[0].no} to ${c[c.length - 1].no}` : c.map(x => x.no).join(', ');
  return `For installments ${nos}${c.some(x => x.advance) ? ', some in advance' : ''}`;
};

/** Where the officer looks first: what is open, from the last paid instalment on. */
const nearby = (rows: LoanInstalment[]) => {
  const open = rows.findIndex(r => r.status !== 'PAID' && r.status !== 'PENDING');
  const from = Math.max(0, (open < 0 ? rows.length : open) - 1);
  return rows.slice(from, from + 4);
};

/**
 * One running loan (60): what is due, collecting it (61, with a promise when less), paying it off (67, 68), the Autopay result, receipts (62)
 * and the statement (63). All figures are the server's.
 */
const ApiLoanAccount: React.FC<{ loanId: number; followUp?: FollowupKind; queue?: { loanId: number; name: string }[] }> = ({ loanId, followUp, queue }) => {
  const { theme: { themeColor } } = useTheme();
  const s = getStyles(themeColor);
  const toast = useToast();
  const navigation = useNavigation<any>();
  const { open, opening } = useOpenFile();
  /** The follow-up sheet (73) and how it opened. */
  const [following, setFollowing] = useState<FollowupKind | null>(null);
  const { dispatch, collect, call } = useCollectApi();
  const read = call('fetchLoan');
  const loan = collect.loan?.loanId === loanId ? collect.loan : null;
  const pending = loan ? collect.pendingPayment : null;
  const [collecting, setCollecting] = useState(false);
  const [allOpen, setAllOpen] = useState(false);
  const [receipt, setReceipt] = useState<LoanReceipt | null>(null);
  /** The receipt on screen is of the payment just taken: only then it offers the next member of the meeting. */
  const [justPaid, setJustPaid] = useState(false);
  /** The receipt on screen closed the loan (68). */
  const [paidOff, setPaidOff] = useState(false);
  const [payingOff, setPayingOff] = useState(false);
  const payoff = collect.payoff?.loanId === loanId ? collect.payoff : null;

  const load = useCallback(() => {
    dispatch(collectRequests.fetchLoan(loanId));
  }, [dispatch, loanId]);
  // 162 (30 Dec 2026): the branch takes back a wrong receipt. Always the last one, and never by who took the money; the server checks both again.
  const menu = useAppSelector(st => st.branch.menu);
  const me = useAppSelector(st => st.auth.user?.id);
  const [reversing, setReversing] = useState<LoanReceipt | null>(null);
  const last = loan?.receipts.find(r => r.status !== 'Reversed');
  const canReverse = (r: LoanReceipt) =>
    r.id === last?.id && r.collectedBy?.id !== me && (may(menu, 'collections:edit') || (may(menu, 'collectionApprovals:edit') && r.approval?.status !== 'APPROVED'));
  const reverse = (reason: string) => {
    const r = reversing!;
    setReversing(null);
    dispatch(branchRequests.reverseReceipt({ receiptId: r.id, reason }, {
      onSuccess: answer => { dispatch(collectActions.loanLoaded(answer)); toast.show(`${r.receiptNo} is reversed. The installment is due again.`); },
      // Somebody did it first, or a later receipt came: the message, and the loan as it stands now.
      onError: (e: ApiError) => { toast.show(e.message, { tone: 'danger' }); load(); },
    }));
  };
  useFocusEffect(load);
  // A cash receipt the branch has not checked yet: it is checked only after the cash is deposited and counted (65).
  const cashWaits = !!loan?.receipts.some(r => r.mode === 'CASH' && r.status !== 'Reversed' && r.approval?.status === 'PENDING');
  // Only then: cash in hand and who takes it at the branch (64), the step after a cash payment.
  useEffect(() => {
    if (cashWaits) dispatch(collectRequests.fetchCash());
  }, [cashWaits, dispatch]);

  // From the Overdue list: Call (after the dialer) or Record opens the sheet once the loan is here.
  const ready = !!loan;
  useEffect(() => {
    if (!ready || !followUp) return;
    setFollowing(followUp);
    navigation.setParams({ followUp: undefined });
  }, [ready, followUp, navigation]);

  const next = justPaid ? queue?.[0] : undefined;

  const onSaved = (r: LoanReceipt, repeated: boolean, closedIt: boolean) => {
    setCollecting(false);
    setPayingOff(false);
    setReceipt(r);
    setJustPaid(true);
    setPaidOff(closedIt && r.status !== 'Reversed');
    // The office may have taken it back before this answer came.
    if (r.status === 'Reversed') toast.show('This payment was reversed', { tone: 'warning' });
    else if (closedIt) toast.show(repeated ? 'The pay-off was already saved' : 'Loan paid off · waiting for the branch');
    // Received, not paid: the branch approves it first (approval PENDING).
    else toast.show(repeated ? 'The payment was already received' : 'Payment received · waiting for the branch');
  };
  const onError = (e: ApiError) => {
    if (!isSessionError(e)) toast.show(e.message, { tone: e.status === 0 ? 'warning' : 'danger' });
  };
  const onFollowedUp = (f: Followup, repeated: boolean) => {
    setFollowing(null);
    toast.show(repeated ? 'This entry was already saved' : `${f.label} saved`);
  };
  const closeSheet = (why?: string) => {
    setCollecting(false);
    setPayingOff(false);
    if (why) toast.show(why, { tone: 'warning' });
  };
  const check = () =>
    dispatch(collectRequests.checkPayment(loanId, { onSuccess: res => onSaved(res.receipt, res.repeated, res.loan.closedReason === 'PAID_OFF'), onError }));
  /** 67 first: today's amount, then the locked sheet. */
  const askPayoff = () => dispatch(collectRequests.fetchPayoff(loanId, { onSuccess: () => setPayingOff(true), onError }));
  const drop = (after?: () => void) =>
    dispatch(
      collectRequests.dropPayment(loanId, {
        onSuccess: () => {
          toast.show('Look at the payments below before you collect again', { tone: 'warning' });
          after?.();
        },
        onError,
      }),
    );

  // The kept payment cannot be read: there may be one, so nothing is collected until the officer has checked the payments.
  const unread = read.error?.code === 'PENDING_STORAGE';
  if (!loan || unread) {
    return (
      <FileGate
        title="Loan account"
        loading={read.loading || !read.error}
        error={read.error}
        errorTitle="Could not load the loan"
        onRetry={load}
        other={unread ? { label: 'I will check the payments first', loading: call('dropPayment').loading, onPress: () => drop(load) } : undefined}
      />
    );
  }

  // Collect follows the server alone (60 `canCollect`): the app decides nothing by date or amount.
  const canCollect = loan.canCollect && !pending;
  const waits = (loan.waitsForBranch ?? 0) > 0;
  // Nothing more may be taken, nothing blocks it and nothing waits for the branch: the next instalment is already paid.
  const paidAhead = !loan.blocked && !waits && loan.most <= 0;
  // Why not now: the server's reason, else the day the next instalment can be taken from, and the approval it waits for.
  const whyNot = loan.blocked ?? (loan.next && (loan.collectFrom || waits)
    ? `${formatMoney(loan.next.amount)} of ${dayText(loan.next.date)} can be collected${loan.collectFrom ? ` from ${dayText(loan.collectFrom)}` : ''}${waits ? `${loan.collectFrom ? ',' : ''} once the last payment shows as Paid` : ''}`
    : loan.next ? `Next due ${fromApiDate(loan.next.date)}` : undefined);
  // Pay off sits under Collect, lighter (the ActionBar's side link); alone it is the main button.
  const actions: ActionBarAction[] = [
    ...(loan.canPayOff && !pending ? [{ label: 'Pay off loan', icon: 'checkCircle' as const, loading: call('fetchPayoff').loading, onPress: askPayoff }] : []),
    ...(canCollect ? [{ label: loan.dueNow > 0 ? 'Collect payment' : 'Collect in advance', icon: 'wallet' as const, onPress: () => setCollecting(true) }] : []),
    // A running loan the server blocks (the customer asked to return it): the button is there, off, with the reason in the card above.
    ...(!loan.canCollect && loan.blocked && !pending && loan.status !== 'CLOSED' && loan.status !== 'REVERSED' && loan.autopay?.status !== 'SENT'
      ? [{ label: 'Collect payment', icon: 'wallet' as const, disabled: true, onPress: () => undefined }] : []),
    ...(loan.canRepeat ? [{ label: 'Repeat loan', icon: 'repeat' as const, onPress: () => navigation.navigate(MFI_ROUTES.REPEAT_LOAN, { loanId }) }] : []),
  ];
  const pendingMoney = loan.pendingAmount ?? 0;
  // A cash amount that could not be read again just now may be an old one: no deposit step from it.
  const cash = call('fetchCash').error ? null : collect.cash;
  const toDeposit = cashWaits && cash && cash.cashInHand > 0 ? cash : null;
  const openCash = () => navigation.navigate(MFI_ROUTES.CASH);
  if (toDeposit) actions.push({ label: 'Deposit cash', icon: 'banknote', onPress: openCash });
  // A call or visit without an answer is settled the same day, also once nothing is due (it would come back weeks later, locked).
  const followPending = !!collect.pendingFollowup;
  const canRecord = !!loan.canFollowUp || followPending;
  const atBank = loan.autopay?.status === 'SENT' ? loan.autopay : null;
  const autopayFailed = loan.autopay?.status === 'FAILED' && loan.dueNow > 0 ? loan.autopay : null;
  const closedTitle = loan.status === 'CLOSED' && loan.closedReason ? CLOSED_LABEL[loan.closedReason] : LOAN_CHIP[loan.status]?.label ?? loan.status;
  const waived = loan.interestWaived ? ` · ${formatMoney(loan.interestWaived)} interest waived` : '';
  const receiptPath = receipt ? ENDPOINTS.LOAN_RECEIPT(loanId, receipt.id) : '';
  const statementPath = ENDPOINTS.LOAN_STATEMENT(loanId);
  const closed = loan.status === 'CLOSED' || loan.status === 'REVERSED';
  const reversed = (r: LoanReceipt) => r.status === 'Reversed';

  return (
    <ScreenLayout
      title={loan.customer.name}
      subtitle={`Step ${STEP.repay} of ${TOTAL_STAGES} · ${[loan.loanNo, loan.group].filter(Boolean).join(' · ')}`}
      onRefresh={load}
      refreshing={read.loading}
      footer={actions.length ? <ActionBar actions={actions} /> : undefined}>
      {pending ? (
        <PendingSave
          what="payment"
          line={`${formatMoney(pending.amount)} · ${loan.modes.find(m => m.value === pending.mode)?.label ?? pending.mode}`}
          warning="It may already be saved. Do not take the money again: check it first."
          loading={call('checkPayment').loading}
          onCheck={check}
          onDrop={() => drop()}
          dropping={call('dropPayment').loading}
        />
      ) : closed ? (
        <NextStepCard state="done" title={closedTitle} description={loan.closedAt ? `On ${fromApiDate(loan.closedAt)}${waived}` : loan.blocked ?? undefined} />
      ) : atBank ? (
        <NextStepCard state="waiting" title={`Autopay of ${formatMoney(atBank.amount)} is at the bank`} description={loan.blocked ?? 'Take no money until the bank answers.'} />
      ) : !loan.canCollect || paidAhead ? (
        <NextStepCard state={paidAhead ? 'done' : 'waiting'} title={paidAhead ? 'The next installment is already paid' : 'Nothing can be collected now'} description={whyNot} />
      ) : loan.dueNow > 0 ? (
        <NextStepCard
          title={`Collect ${formatMoney(loan.dueNow)} now`}
          description={loan.overdue > 0 ? `${formatMoney(loan.overdue)} overdue · ${loan.missed} ${loan.missed === 1 ? 'installment' : 'installments'} · ${loan.daysLate} days late` : 'Today’s installment'}
        />
      ) : (
        <NextStepCard state="done" title="Nothing due today" description={loan.next ? `Next ${formatMoney(loan.next.amount)} on ${fromApiDate(loan.next.date)}` : undefined} />
      )}
      {toDeposit ? (
        <Callout
          tone="warning"
          icon="banknote"
          title={`Next: deposit ${formatMoney(toDeposit.cashInHand)} cash`}
          description={`${toDeposit.cashiers.length ? `Hand it to ${toDeposit.cashiers.map(c => [c.name, c.role].filter(Boolean).join(' · ')).join(', ')}, or deposit it in the bank` : 'Deposit it in the bank: nobody at your branch takes cash in the app now'}. The branch approves cash payments only after it has counted the cash.`}
          action={{ label: 'Deposit cash', onPress: openCash }}
        />
      ) : cashWaits && cash && cash.waiting > 0 ? (
        <Callout tone="info" icon="clock" title={`${formatMoney(cash.waiting)} cash deposited`} description="The branch counts it, then checks and approves the cash payments." />
      ) : null}
      {autopayFailed ? (
        <Callout
          tone="danger"
          icon="alert"
          title={`Autopay failed · ${formatMoney(autopayFailed.amount)}`}
          description={[`Sent ${fromApiDate(autopayFailed.sentAt)}`, autopayFailed.reason ? `Bank: ${autopayFailed.reason}` : null, 'Collect it in cash or by UPI.'].filter(Boolean).join(' · ')}
        />
      ) : null}
      {read.error && !read.loading ? <Callout tone="warning" icon="alert" title="Could not refresh" description={read.error.message} action={{ label: 'Retry', onPress: load }} /> : null}

      <View style={s.terms}>
        <StatusChip label={loan.status === 'CLOSED' ? closedTitle : LOAN_CHIP[loan.status]?.label ?? loan.status} tone={LOAN_CHIP[loan.status]?.tone ?? 'neutral'} />
        {loan.promise ? <StatusChip size="sm" keepCase icon="calendar" label={promiseLabel(loan.promise)} tone={PROMISE_TONE[loan.promise.status]} /> : null}
        <AppText variant="xs" tone="muted">{`${formatMoney(loan.principal)} · ${loan.interestRate}% · ${loan.frequency.toLowerCase()} ${formatMoney(loan.instalment)}`}</AppText>
      </View>

      <Card padded={false}>
        <StatRow
          topBorder={false}
          items={[
            { label: loan.instalmentsPending ? 'Paid · pending' : 'Paid', value: loan.instalmentsPending ? `${loan.instalmentsPaid} · ${loan.instalmentsPending} / ${loan.instalments}` : `${loan.instalmentsPaid} / ${loan.instalments}` },
            { label: 'Left to pay', value: formatMoney(loan.leftToPay) },
            { label: 'Overdue', value: formatMoney(loan.overdue), danger: loan.overdue > 0 },
          ]}
        />
        {pendingMoney > 0 ? (
          <View style={s.nextDue}>
            <AppText variant="sm" tone="warning" bold num>{`${formatMoney(pendingMoney)} received, waiting for the branch`}</AppText>
          </View>
        ) : null}
        {loan.next ? (
          <View style={s.nextDue}>
            <AppText variant="sm" tone="muted">Next due <AppText variant="sm" bold num>{`${fromApiDate(loan.next.date)} · ${formatMoney(loan.next.amount)}`}</AppText></AppText>
          </View>
        ) : null}
      </Card>

      <SectionCard title="Installments" icon="calendar" titleStyle="bold">
        <DataTable columns={COLUMNS} rows={nearby(loan.schedule)} rowTone={r => (r.status === 'OVERDUE' ? 'danger' : undefined)} />
        <AppButton size="sm" variant="ghost" title={`View all ${loan.instalments}`} onPress={() => setAllOpen(true)} />
      </SectionCard>

      <SectionCard title="Payments" icon="receipt" titleStyle="bold" flush meta={loan.receipts.length ? String(loan.receipts.length) : undefined}>
        {loan.receipts.map((r, i) => (
          <ListRow
            key={r.id}
            divider={i > 0}
            icon={reversed(r) ? 'xCircle' : 'wallet'}
            tone={reversed(r) ? 'danger' : 'success'}
            title={r.receiptNo}
            subtitle={[
              fromApiDate(r.collectedAt),
              r.mode === 'CASH' ? 'Cash' : r.mode,
              reversed(r) ? `Reversed: ${r.reversalReason ?? 'by the office'}` : coversText(r),
              !reversed(r) && r.approval && r.approval.status !== 'APPROVED' ? (r.approval.status === 'PENDING' ? 'Pending' : 'Checked') : null,
              r.promise ? promiseLabel(r.promise) : null,
            ].filter(Boolean).join(' · ')}
            right={<AppText variant="sm" bold num tone={reversed(r) ? 'muted' : 'default'} style={reversed(r) ? { textDecorationLine: 'line-through' } : undefined}>{formatMoney(r.amount)}</AppText>}
            onPress={() => setReceipt(r)}
          />
        ))}
        {!loan.receipts.length ? <AppText variant="sm" tone="muted" style={{ padding: 14 }}>No payments yet.</AppText> : null}
      </SectionCard>

      {loan.followups?.length || canRecord ? (
        <SectionCard title="Calls and visits" icon="phone" titleStyle="bold" flush meta={loan.followupsTotal ? String(loan.followupsTotal) : undefined}>
          {canRecord ? (
            <View style={s.followActions}>
              <AppButton
                size="sm"
                variant="secondary"
                icon={followPending ? 'refresh' : 'pen'}
                title={followPending ? 'Send the last entry again' : 'Record a call or visit'}
                onPress={() => setFollowing('VISIT')}
              />
            </View>
          ) : null}
          {(loan.followups ?? []).map((f, i) => (
            <ListRow
              key={f.id}
              divider={i > 0 || canRecord}
              icon={f.kind === 'CALL' ? 'phone' : 'mapPin'}
              tone={f.promise ? 'warning' : 'neutral'}
              title={f.label}
              subtitle={[fromApiDate(f.at), f.by?.name, f.note, f.promise ? promiseLabel(f.promise) : null].filter(Boolean).join(' · ')}
              right={<AppText variant="xs" tone="muted" num>{formatMoney(f.due)}</AppText>}
            />
          ))}
        </SectionCard>
      ) : null}

      <Card>
        <AppButton variant="secondary" icon="file" title="View the statement" loading={opening === statementPath} onPress={() => open(statementPath, `Statement-${loan.loanNo}`)} />
        {canSaveToDownloads ? <AppButton size="sm" variant="ghost" title="Download the statement" onPress={() => open(statementPath, `Statement-${loan.loanNo}`, true)} /> : null}
      </Card>

      {canRecord ? (
        <FollowUpSheet visible={!!following} kind={following ?? 'VISIT'} loan={loan} onSaved={onFollowedUp} onClose={why => { setFollowing(null); if (why) toast.show(why, { tone: 'warning' }); }} />
      ) : null}
      <PaymentSheet visible={collecting} onClose={closeSheet} loan={loan} onSaved={(r, repeated) => onSaved(r, repeated, false)} />
      <PaymentSheet visible={payingOff && !!payoff} onClose={closeSheet} loan={loan} payoff={payoff} onSaved={(r, repeated) => onSaved(r, repeated, true)} />
      <BottomSheet visible={allOpen} onClose={() => setAllOpen(false)} title="All installments" meta={loan.loanNo} maxHeight={0.95}>
        <DataTable columns={COLUMNS} rows={loan.schedule} rowTone={r => (r.status === 'OVERDUE' ? 'danger' : undefined)} />
      </BottomSheet>
      {reversing ? <Reason title={`Reverse ${reversing.receiptNo}`} text={`${formatMoney(reversing.amount)} is taken off the loan and the installment is due again. The customer gets an SMS.`} button="Reverse the payment" onClose={() => setReversing(null)} onSave={reverse} /> : null}
      <BottomSheet
        visible={!!receipt}
        onClose={() => { setReceipt(null); setJustPaid(false); }}
        title={receipt && reversed(receipt) ? 'Reversed payment' : paidOff ? 'Loan paid off' : receipt?.approval && receipt.approval.status !== 'APPROVED' ? 'Received · pending' : 'Receipt'}
        meta={receipt?.receiptNo}
        footer={
          receipt ? (
            <>
              {next ? (
                <AppButton size="lg" icon="chevRight" title={`Next: ${next.name}`} onPress={() => navigation.replace(MFI_ROUTES.LOAN_ACCOUNT, { loanId: next.loanId, queue: queue?.slice(1) })} />
              ) : null}
              {/* 28 Dec 2026: a cash receipt the branch has not approved yet leads straight to Cash in hand (64). */}
              {receipt.mode === 'CASH' && !reversed(receipt) && receipt.approval && receipt.approval.status !== 'APPROVED' ? (
                <AppButton size="lg" variant="secondary" icon="banknote" title="Deposit cash" onPress={() => { setReceipt(null); setJustPaid(false); openCash(); }} />
              ) : null}
              <AppButton size="lg" variant={next ? 'secondary' : undefined} icon="receipt" title="View the receipt" loading={opening === receiptPath} onPress={() => open(receiptPath, `Receipt-${receipt.receiptNo}`)} />
              {canSaveToDownloads ? <AppButton variant="ghost" title="Download" onPress={() => open(receiptPath, `Receipt-${receipt.receiptNo}`, true)} /> : null}
              {canReverse(receipt) ? <AppButton variant="ghost" title="Reverse this payment" onPress={() => { setReversing(receipt); setReceipt(null); setJustPaid(false); }} /> : null}
            </>
          ) : undefined
        }>
        {receipt ? (
          <>
            {reversed(receipt) ? <Callout tone="danger" icon="xCircle" title="The office took this payment back" description={receipt.reversalReason ?? undefined} /> : null}
            <KeyValueList
              divided
              items={[
                { label: 'Amount', value: formatMoney(receipt.amount), bold: true },
                { label: 'Mode', value: loan.modes.find(m => m.value === receipt.mode)?.label ?? receipt.mode },
                ...(receipt.reference ? [{ label: 'UPI reference', value: receipt.reference }] : []),
                { label: 'Paid by', value: loan.paidByOptions.find(p => p.value === receipt.paidBy)?.label ?? receipt.paidBy },
                { label: 'Principal · interest', value: `${formatMoney(receipt.principal)} · ${formatMoney(receipt.interest)}` },
                { label: 'Date', value: fromApiDate(receipt.collectedAt) },
                ...(receipt.collectedBy ? [{ label: 'Collected by', value: receipt.collectedBy.name }] : []),
                ...(receipt.promise ? [{ label: 'Promise', value: `${promiseLabel(receipt.promise)} · ${receipt.promise.reason}` }] : []),
                ...(coversText(receipt) ? [{ label: 'Installments', value: coversText(receipt)! }] : []),
                ...(receipt.approval && !reversed(receipt) ? [{ label: 'Branch', value: APPROVAL_TEXT[receipt.approval.status] ?? receipt.approval.status }] : []),
              ]}
            />
          </>
        ) : null}
      </BottomSheet>
    </ScreenLayout>
  );
};

export default ApiLoanAccount;
