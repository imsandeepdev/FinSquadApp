import React, { useCallback, useState } from 'react';
import { View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import {
  ActionBar, ActionBarAction, AppButton, AppText, BottomSheet, Callout, Card, DataTable, KeyValueList, ListRow, NextStepCard, ScreenLayout, SectionCard, StatusChip,
} from '../../../../components';
import type { Column } from '../../../../components';
import { ENDPOINTS } from '../../../../reduxSaga/Config';
import { useTheme } from '../../../../utils/provider/themeProvider';
import { useToast } from '../../../../utils/provider/toastProvider';
import { formatMoney } from '../../../../utils/format';
import { canSaveToDownloads } from '../../../../utils/openFile';
import { fromApiDate, isSessionError } from '../../../../reduxSaga/Helper/common/apiHelper';
import { collectRequests } from '../../../../reduxSaga/Slice/collect/collectSlice';
import { ApiError } from '../../../../reduxSaga/TypeRequest/common/apiTypes';
import { InstalmentStatus, LoanAccount, LoanInstalment, LoanReceipt } from '../../../../reduxSaga/TypeRequest/collect';
import { STEP, TOTAL_STAGES } from '../../const';
import FileGate from '../../Onboarding/FileGate';
import { useCollectApi } from '../../useStageApi';
import { useOpenFile } from '../../useOpenFile';
import PaymentSheet from '../PaymentSheet';
import PendingSave from '../PendingSave';
import StatRow from '../StatRow';
import { getStyles } from './styles';

const CHIP: Record<InstalmentStatus, { label: string; tone: 'success' | 'warning' | 'danger' | 'info' | 'neutral' }> = {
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

const COLUMNS: Column<LoanInstalment>[] = [
  { key: 'no', title: '#', flex: 0.5 },
  { key: 'dueDate', title: 'Due', flex: 1.5, render: r => <AppText variant="xs" num>{fromApiDate(r.dueDate)}</AppText> },
  { key: 'amount', title: 'Amount', flex: 1.2, align: 'right', render: r => <AppText variant="xs" num>{formatMoney(r.amount)}</AppText> },
  { key: 'left', title: 'Left', flex: 1.2, align: 'right', render: r => <AppText variant="xs" num>{formatMoney(r.left)}</AppText> },
  { key: 'status', title: '', flex: 1.4, align: 'right', render: r => <AppText variant="xs" bold tone={r.status === 'OVERDUE' ? 'danger' : r.status === 'PAID' ? 'success' : 'muted'}>{CHIP[r.status]?.label ?? r.status}</AppText> },
];

/** Where the officer looks first: what is open, from the last paid instalment on. */
const nearby = (rows: LoanInstalment[]) => {
  const open = rows.findIndex(r => r.status !== 'PAID');
  const from = Math.max(0, (open < 0 ? rows.length : open) - 1);
  return rows.slice(from, from + 4);
};

/** One running loan (60): what is due, collecting it (61), receipts (62) and the statement (63). All figures are the server's. */
const ApiLoanAccount: React.FC<{ loanId: number }> = ({ loanId }) => {
  const { theme: { themeColor } } = useTheme();
  const s = getStyles(themeColor);
  const toast = useToast();
  const { open, opening } = useOpenFile();
  const { dispatch, collect, call } = useCollectApi();
  const read = call('fetchLoan');
  const loan = collect.loan?.loanId === loanId ? collect.loan : null;
  const pending = loan ? collect.pendingPayment : null;
  const [collecting, setCollecting] = useState(false);
  const [allOpen, setAllOpen] = useState(false);
  const [receipt, setReceipt] = useState<LoanReceipt | null>(null);

  const load = useCallback(() => {
    dispatch(collectRequests.fetchLoan(loanId));
  }, [dispatch, loanId]);
  useFocusEffect(load);

  const onSaved = (r: LoanReceipt, repeated: boolean) => {
    setCollecting(false);
    setReceipt(r);
    // The office may have taken it back before this answer came.
    if (r.status === 'Reversed') toast.show('This payment was reversed', { tone: 'warning' });
    else toast.show(repeated ? 'The payment was already saved' : 'Payment saved');
  };
  const onError = (e: ApiError) => {
    if (!isSessionError(e)) toast.show(e.message, { tone: e.status === 0 ? 'warning' : 'danger' });
  };
  const check = () => dispatch(collectRequests.checkPayment(loanId, { onSuccess: res => onSaved(res.receipt, res.repeated), onError }));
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

  const paidAhead = loan.canCollect && loan.most <= 0;
  const canCollect = loan.canCollect && loan.most > 0 && !pending;
  const actions: ActionBarAction[] = canCollect ? [{ label: 'Collect payment', icon: 'wallet', onPress: () => setCollecting(true) }] : [];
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
        <NextStepCard state="done" title={LOAN_CHIP[loan.status].label} description={loan.closedAt ? `On ${fromApiDate(loan.closedAt)}` : loan.blocked ?? undefined} />
      ) : !loan.canCollect || paidAhead ? (
        <NextStepCard state={paidAhead ? 'done' : 'waiting'} title={paidAhead ? 'The next instalment is already paid' : 'Nothing can be collected now'} description={loan.blocked ?? (loan.next ? `Next due ${fromApiDate(loan.next.date)}` : undefined)} />
      ) : loan.dueNow > 0 ? (
        <NextStepCard
          title={`Collect ${formatMoney(loan.dueNow)} now`}
          description={loan.overdue > 0 ? `${formatMoney(loan.overdue)} overdue · ${loan.missed} ${loan.missed === 1 ? 'instalment' : 'instalments'} · ${loan.daysLate} days late` : 'Today’s instalment'}
        />
      ) : (
        <NextStepCard state="done" title="Nothing due today" description={loan.next ? `Next ${formatMoney(loan.next.amount)} on ${fromApiDate(loan.next.date)}` : undefined} />
      )}
      {read.error && !read.loading ? <Callout tone="warning" icon="alert" title="Could not refresh" description={read.error.message} action={{ label: 'Retry', onPress: load }} /> : null}

      <View style={s.terms}>
        <StatusChip label={LOAN_CHIP[loan.status]?.label ?? loan.status} tone={LOAN_CHIP[loan.status]?.tone ?? 'neutral'} />
        <AppText variant="xs" tone="muted">{`${formatMoney(loan.principal)} · ${loan.interestRate}% · ${loan.frequency.toLowerCase()} ${formatMoney(loan.instalment)}`}</AppText>
      </View>

      <Card padded={false}>
        <StatRow
          topBorder={false}
          items={[
            { label: 'Paid', value: `${loan.instalmentsPaid} / ${loan.instalments}` },
            { label: 'Left to pay', value: formatMoney(loan.leftToPay) },
            { label: 'Overdue', value: formatMoney(loan.overdue), danger: loan.overdue > 0 },
          ]}
        />
        {loan.next ? (
          <View style={s.nextDue}>
            <AppText variant="sm" tone="muted">Next due <AppText variant="sm" bold num>{`${fromApiDate(loan.next.date)} · ${formatMoney(loan.next.amount)}`}</AppText></AppText>
          </View>
        ) : null}
      </Card>

      <SectionCard title="Instalments" icon="calendar" titleStyle="bold">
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
            subtitle={[fromApiDate(r.collectedAt), r.mode === 'CASH' ? 'Cash' : r.mode, reversed(r) ? `Reversed: ${r.reversalReason ?? 'by the office'}` : null].filter(Boolean).join(' · ')}
            right={<AppText variant="sm" bold num tone={reversed(r) ? 'muted' : 'default'} style={reversed(r) ? { textDecorationLine: 'line-through' } : undefined}>{formatMoney(r.amount)}</AppText>}
            onPress={() => setReceipt(r)}
          />
        ))}
        {!loan.receipts.length ? <AppText variant="sm" tone="muted" style={{ padding: 14 }}>No payments yet.</AppText> : null}
      </SectionCard>

      <Card>
        <AppButton variant="secondary" icon="file" title="View the statement" loading={opening === statementPath} onPress={() => open(statementPath, `Statement-${loan.loanNo}`)} />
        {canSaveToDownloads ? <AppButton size="sm" variant="ghost" title="Download the statement" onPress={() => open(statementPath, `Statement-${loan.loanNo}`, true)} /> : null}
      </Card>

      <PaymentSheet visible={collecting} onClose={() => setCollecting(false)} loan={loan} onSaved={onSaved} />
      <BottomSheet visible={allOpen} onClose={() => setAllOpen(false)} title="All instalments" meta={loan.loanNo} maxHeight={0.95}>
        <DataTable columns={COLUMNS} rows={loan.schedule} rowTone={r => (r.status === 'OVERDUE' ? 'danger' : undefined)} />
      </BottomSheet>
      <BottomSheet
        visible={!!receipt}
        onClose={() => setReceipt(null)}
        title={receipt && reversed(receipt) ? 'Reversed payment' : 'Receipt'}
        meta={receipt?.receiptNo}
        footer={
          receipt ? (
            <>
              <AppButton size="lg" icon="receipt" title="View the receipt" loading={opening === receiptPath} onPress={() => open(receiptPath, `Receipt-${receipt.receiptNo}`)} />
              {canSaveToDownloads ? <AppButton variant="ghost" title="Download" onPress={() => open(receiptPath, `Receipt-${receipt.receiptNo}`, true)} /> : null}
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
              ]}
            />
          </>
        ) : null}
      </BottomSheet>
    </ScreenLayout>
  );
};

export default ApiLoanAccount;
