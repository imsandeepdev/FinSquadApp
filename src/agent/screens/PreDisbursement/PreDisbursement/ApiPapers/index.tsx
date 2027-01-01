import React, { useState } from 'react';
import { View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import {
  ActionBar, ActionBarAction, AppButton, AppText, BottomSheet, Callout, Card, DataTable, DocUploadSheet, IconName, KeyValueList, NextStepCard,
  ScreenLayout, SectionCard, SegmentedControl, StatusChip,
} from '../../../../../common/components';
import { useTheme } from '../../../../../common/utils/provider/themeProvider';
import { useToast } from '../../../../../common/utils/provider/toastProvider';
import { MFI_ROUTES } from '../../../../../common/utils/const';
import { fromApiDate } from '../../../../../reduxSaga/Helper/common/apiHelper';
import { formatMoney } from '../../../../../common/utils/format';
import { toUploadFile } from '../../../../../reduxSaga/Helper/onboarding/onboardingHelper';
import { officerTask } from '../../../../../reduxSaga/Helper/payout/payoutHelper';
import { onboardingRequests } from '../../../../../reduxSaga/Slice/onboarding/onboardingSlice';
import { payoutRequests } from '../../../../../reduxSaga/Slice/payout/payoutSlice';
import { PaperAction, PaperItem, RepaymentModeCode } from '../../../../../reduxSaga/TypeRequest/payout';
import { STEP, TOTAL_STAGES, stageProps } from '../../../const';
import FileGate from '../../../Onboarding/FileGate';
import { useApiError } from '../../../Onboarding/useOnboarding';
import { usePapers } from '../../../useStageApi';
import BankSheet from '../BankSheet';
import Checklist from '../Checklist';
import { ChecklistItem, Owner, OWNER_LABEL } from '../const';
import { getStyles } from '../AgentView/styles';

/** What each row's action opens; an action not listed here gets no button (INSURANCE is for Operations). */
// `cta` shares the footer's one line with Refresh: keep it short enough for a small phone.
const ACTIONS: Record<PaperAction, { row: string; cta: string; icon: IconName }> = {
  BANK_ACCOUNT: { row: 'Add', cta: 'Add the bank account', icon: 'banknote' },
  AGREEMENT: { row: 'Open', cta: 'Loan agreement', icon: 'pen' },
  MANDATE: { row: 'Open', cta: 'Set up Autopay', icon: 'repeat' },
  CENTER_DECLARATION: { row: 'Sign', cta: 'Sign the declaration', icon: 'pen' },
  CONDITION: { row: 'Photo', cta: 'Take the photo', icon: 'camera' },
  LOAN_CONFIRMATION: { row: 'Open', cta: 'Accept the revised KFS', icon: 'file' },
};
const known = (action: string): action is PaperAction => action in ACTIONS;

const OWNER: Record<PaperItem['owner'], Owner> = { officer: 'you', customer: 'customer', operations: 'operations', credit: 'credit' };
const WAITING_FOR: Record<string, string> = { officer: 'You', operations: 'Operations', credit: 'Credit team', customer: 'Customer', bank: 'Bank' };

/**
 * Payout checklist of one customer (47), drawn as the server sends it. The officer completes the papers here; Operations pays the
 * loan on the web panel. Every save (48 to 55) answers the whole checklist again.
 */
const ApiPapers: React.FC<{ customerId: number }> = ({ customerId }) => {
  const navigation = useNavigation<any>();
  const { theme: { themeColor } } = useTheme();
  const s = getStyles(themeColor);
  const toast = useToast();
  const onApiError = useApiError();
  const { dispatch, papers, read, load, call } = usePapers(customerId);
  const [bankOpen, setBankOpen] = useState(false);
  const [scheduleOpen, setScheduleOpen] = useState(false);
  const [condition, setCondition] = useState<{ id: number; name: string; open: boolean }>({ id: 0, name: '', open: false });

  if (!papers) {
    return <FileGate title="Get ready for payout" loading={read.loading || !read.error} error={read.error} errorTitle="Could not load the checklist" onRetry={load} />;
  }

  const { payout, payoutStatus: status, bankAccount: bank, agreement, mandate } = papers;
  // Another agent's customer (`canEdit` false): no paper of this file is this person's to finish.
  const task = papers.canEdit === false ? null : officerTask(papers, known);
  const paid = status.state === 'PAID';
  const refreshing = call('refreshPapers').loading;
  const refresh = () => dispatch(payoutRequests.refreshPapers(undefined, { onError: onApiError }));

  const open = (item: PaperItem) => {
    switch (item.action) {
      case 'BANK_ACCOUNT':
        return setBankOpen(true);
      case 'AGREEMENT':
        return navigation.navigate(MFI_ROUTES.ESIGN, { customerId });
      case 'MANDATE':
        return navigation.navigate(MFI_ROUTES.MANDATE, { customerId });
      case 'CENTER_DECLARATION':
        return papers.center && navigation.navigate(MFI_ROUTES.CENTRE_DECLARATION, { centerId: papers.center.id });
      case 'CONDITION':
        return item.conditionId !== undefined && setCondition({ id: item.conditionId, name: item.label, open: true });
      case 'LOAN_CONFIRMATION':
        // The KFS screen works on the open customer's file.
        return dispatch(onboardingRequests.getCustomer(customerId, { onSuccess: () => navigation.navigate(MFI_ROUTES.KFS), onError: onApiError }));
      default:
        return undefined;
    }
  };

  // Nothing changes once the money is on its way, or when the customer is another agent's (`canEdit` false): only to look at.
  const fixed = papers.payoutStarted || papers.canEdit === false;
  const rows: ChecklistItem[] = papers.items.map(i => {
    const opens = !fixed && i.status !== 'done' && !!i.action && known(i.action);
    const sent = i.action === 'CONDITION' && !!i.evidence;
    return {
      key: i.key,
      title: i.label,
      owner: OWNER[i.owner] ?? 'system',
      meta: i.detail ?? '',
      status: i.status === 'done' ? 'done' : i.status === 'failed' ? 'failed' : i.key === task?.key ? 'current' : 'pending',
      action: opens ? { label: sent ? 'Again' : ACTIONS[i.action as PaperAction].row, route: i.key } : undefined,
    };
  });
  const openRow = (key: string) => {
    const item = papers.items.find(i => i.key === key);
    if (item) open(item);
  };

  const refreshAction: ActionBarAction = { label: 'Refresh', icon: 'refresh', loading: refreshing, onPress: refresh };
  const actions: ActionBarAction[] = paid
    ? papers.loanAccountId
      ? [{ label: 'Open the loan', icon: 'arrowRight', onPress: () => navigation.navigate(MFI_ROUTES.LOAN_ACCOUNT, { loanId: papers.loanAccountId }) }]
      : [refreshAction]
    : task
    ? [refreshAction, { label: ACTIONS[task.action as PaperAction].cta, icon: ACTIONS[task.action as PaperAction].icon, onPress: () => open(task) }]
    // Every paper of the officer is done: the next stage is the payout itself (stage 9), which someone else makes.
    // The way on is the list that shows how far it is; Refresh stays beside it, small.
    : [refreshAction, { label: 'See the disburse status', icon: 'banknote', onPress: () => navigation.navigate(MFI_ROUTES.PAYOUTS) }];

  const sendPhoto = (uri: string, asset: Parameters<typeof toUploadFile>[0]) =>
    dispatch(
      payoutRequests.sendConditionPhoto(
        { conditionId: condition.id, file: toUploadFile({ ...asset, uri }, 'condition.jpg') },
        { onSuccess: () => toast.show('Photo sent · Operations checks it'), onError: onApiError },
      ),
    );

  const first = papers.schedule.slice(0, 4).map(r => ({ n: r.no, due: fromApiDate(r.date), emi: formatMoney(r.instalment) }));
  const all = papers.schedule.map(r => ({ n: r.no, due: fromApiDate(r.date), emi: formatMoney(r.instalment) }));
  const columns = [
    { key: 'n' as const, title: '#', flex: 0.5 },
    { key: 'due' as const, title: 'Due date', align: 'right' as const },
    { key: 'emi' as const, title: 'Installment', align: 'right' as const },
  ];

  return (
    <ScreenLayout
      title="Get ready for payout"
      subtitle={`Step ${STEP.predisb} of ${TOTAL_STAGES} · ${papers.customer.name} · ${papers.application.applicationNo}`}
      stage={stageProps(paid ? STEP.disburse : STEP.predisb)}
      onRefresh={load}
      refreshing={read.loading}
      // One line: a small Refresh beside the task's own button (alone, each button is full width).
      footer={<ActionBar layout={actions.length > 1 ? 'row' : undefined} actions={actions} />}>
      {paid ? (
        <NextStepCard state="done" title={`${formatMoney(status.netAmount ?? payout.netAmount)} paid to the customer`} description={[status.utr ? `UTR ${status.utr}` : null, fromApiDate(status.paidAt)].filter(Boolean).join(' · ')} />
      ) : (
        <NextStepCard
          state={task ? 'now' : 'waiting'}
          who={task ? undefined : WAITING_FOR[status.owner ?? ''] ?? OWNER_LABEL.operations}
          title={task ? task.label : status.text}
          description={task ? task.detail ?? undefined : 'Your part is done. The payout is made by them: follow it under Disburse status, or refresh here.'}
          progress={{ done: papers.done, total: papers.total, label: `${papers.done} of ${papers.total} checks done` }}
        />
      )}
      {read.error && !read.loading ? <Callout tone="warning" icon="alert" title="Could not refresh" description={read.error.message} action={{ label: 'Retry', onPress: load }} /> : null}

      <Checklist items={rows} onAction={a => openRow(a.route)} />

      <View style={s.modeGroup}>
        <AppText variant="sm" bold tone="muted">Repayment mode</AppText>
        {fixed ? (
          <AppText variant="sm" bold>{papers.repaymentModes.find(m => m.value === papers.repaymentMode)?.label ?? papers.repaymentMode ?? ''}</AppText>
        ) : (
          <SegmentedControl
            small
            options={papers.repaymentModes.map(m => ({ value: m.value, label: m.value === 'UPI' ? 'UPI' : m.value.charAt(0) + m.value.slice(1).toLowerCase() }))}
            value={papers.repaymentMode ?? ''}
            onChange={v => v !== papers.repaymentMode && dispatch(payoutRequests.setRepaymentMode(v as RepaymentModeCode, { onError: onApiError }))}
          />
        )}
        {fixed ? null : <AppText variant="xs" tone="muted">{papers.repaymentModes.find(m => m.value === papers.repaymentMode)?.label ?? 'Choose how the customer repays'}</AppText>}
      </View>

      {bank ? (
        <Card>
          <View style={s.bankRow}>
            <View style={s.bankText}>
              <AppText variant="sm" bold>{bank.bankName}</AppText>
              <AppText variant="caption" tone="muted" num>{`${bank.maskedNumber} · ${bank.accountType} · ${bank.ifsc}`}</AppText>
            </View>
            <StatusChip label="₹1 checked" tone="success" icon="check" size="sm" keepCase />
          </View>
          <AppText variant="xs" style={s.holder}>{`${bank.beneficiaryName ?? bank.holderNameEntered} · name match ${bank.nameMatchScore ?? '–'}%`}</AppText>
          {fixed ? null : <AppButton size="sm" variant="tonal" title="Use another account" containerStyle={s.holder} onPress={() => setBankOpen(true)} />}
        </Card>
      ) : null}

      {agreement || mandate ? (
        <Card>
          <View style={{ gap: 8 }}>
            {agreement ? <AppButton variant="secondary" icon="file" title={`Loan agreement · ${agreement.status.toLowerCase()}`} onPress={() => navigation.navigate(MFI_ROUTES.ESIGN, { customerId })} /> : null}
            {mandate && papers.repaymentMode === 'AUTOPAY' ? (
              <AppButton variant="secondary" icon="repeat" title={`Autopay · ${mandate.status.toLowerCase()}`} onPress={() => navigation.navigate(MFI_ROUTES.MANDATE, { customerId })} />
            ) : null}
          </View>
        </Card>
      ) : null}

      <SectionCard title="Payout" icon="banknote" titleStyle="bold">
        <KeyValueList
          items={[
            { label: 'Loan amount', value: formatMoney(payout.loanAmount) },
            { label: 'Fees', value: `−${formatMoney(payout.fees)}` },
            { label: 'Customer receives', value: formatMoney(payout.netAmount), bold: true },
            { label: 'Installments', value: `${formatMoney(payout.instalment)} × ${payout.instalments}` },
          ]}
        />
      </SectionCard>

      {first.length ? (
        <SectionCard title="Installments" icon="calendar" titleStyle="bold" meta={paid ? undefined : 'dates are fixed at the payout'}>
          <DataTable columns={columns} rows={first} />
          {all.length > first.length ? <AppButton size="sm" variant="ghost" title={`View all ${all.length}`} onPress={() => setScheduleOpen(true)} /> : null}
        </SectionCard>
      ) : null}

      <BankSheet visible={bankOpen} onClose={() => setBankOpen(false)} customerName={papers.customer.name} nameMatchNeeded={papers.nameMatchNeeded} />
      <DocUploadSheet visible={condition.open} onClose={() => setCondition(c => ({ ...c, open: false }))} docName={condition.name} cameraOnly onPicked={sendPhoto} />
      <BottomSheet visible={scheduleOpen} onClose={() => setScheduleOpen(false)} title="Installments" maxHeight={0.95}>
        <DataTable columns={columns} rows={all} />
      </BottomSheet>
    </ScreenLayout>
  );
};

export default ApiPapers;
