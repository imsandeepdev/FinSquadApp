import React, { useCallback, useState } from 'react';
import { View } from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { ActionBar, AppButton, AppText, Callout, Card, EmptyState, KeyValueList, ListRow, MeterBar, NextStepCard, ScreenLayout, SectionCard, StatusChip } from '../../../../common/components';
import { ENDPOINTS } from '../../../../reduxSaga/Config';
import { responsiveSize as rs } from '../../../../common/res';
import { MFI_ROUTES } from '../../../../common/utils/const';
import { formatMoney } from '../../../../common/utils/format';
import { useTheme } from '../../../../common/utils/provider/themeProvider';
import { useToast } from '../../../../common/utils/provider/toastProvider';
import { fromApiDate, isSessionError } from '../../../../reduxSaga/Helper/common/apiHelper';
import { NOTHING_SAVED, denominationCounts } from '../../../../reduxSaga/Helper/collect/collectHelper';
import { collectRequests } from '../../../../reduxSaga/Slice/collect/collectSlice';
import { ApiError } from '../../../../reduxSaga/TypeRequest/common/apiTypes';
import { Deposit } from '../../../../reduxSaga/TypeRequest/collect';
import { goToTab, TABS } from '../../const';
import FileGate from '../../Onboarding/FileGate';
import { useCollectApi } from '../../useStageApi';
import { useOpenFile } from '../../../../common/utils/hooks/useOpenFile';
import PendingSave from '../PendingSave';
import StatRow from '../StatRow';
import DepositSheet from './DepositSheet';

const STATUS: Record<Deposit['status'], { label: string; tone: 'warning' | 'success' | 'danger'; icon: 'clock' | 'check' | 'xCircle' }> = {
  PENDING: { label: 'Branch verifies', tone: 'warning', icon: 'clock' },
  VERIFIED: { label: 'Verified', tone: 'success', icon: 'check' },
  REJECTED: { label: 'Refused', tone: 'danger', icon: 'xCircle' },
};

/** Cash in hand (64): what the officer holds, the last deposits and whether the branch counted them, and a new deposit (65). */
const CashScreen = () => {
  const { theme: { themeColor } } = useTheme();
  const toast = useToast();
  const navigation = useNavigation<any>();
  const { open, opening } = useOpenFile();
  const { dispatch, collect, call } = useCollectApi();
  const read = call('fetchCash');
  const { cash, pendingDeposit: pending } = collect;
  const [sheet, setSheet] = useState(false);
  const [refill, setRefill] = useState<React.ComponentProps<typeof DepositSheet>['initial']>(null);

  const load = useCallback(() => {
    dispatch(collectRequests.fetchCash());
  }, [dispatch]);
  useFocusEffect(load);

  const onSaved = (d: Deposit, repeated: boolean) => {
    setSheet(false);
    setRefill(null);
    // Its state now decides the words: the branch may have refused it before this answer came.
    if (d.status === 'REJECTED') toast.show(`The branch refused this deposit${d.note ? `: ${d.note}` : ''}`, { tone: 'danger' });
    else toast.show(d.status === 'VERIFIED' ? 'The branch has verified this deposit' : repeated ? 'The deposit was already saved · the branch verifies it' : 'Deposit saved · the branch verifies it');
  };
  const check = () =>
    dispatch(
      collectRequests.checkDeposit(undefined, {
        onSuccess: res => onSaved(res.deposit, res.repeated),
        onError: (e: ApiError) => {
          if (isSessionError(e)) return;
          toast.show(e.message, { tone: e.status === 0 ? 'warning' : 'danger' });
          // It had not been saved (a bank deposit then asks for its photo): the form opens again with what was counted.
          // CLIENT_REF_USED: another deposit is saved under this id; NO_BRANCH: nothing to fix in the form. Neither opens it again.
          if (pending && NOTHING_SAVED.includes(e.status) && e.code !== 'CLIENT_REF_USED' && e.code !== 'NO_BRANCH') {
            setRefill({
              counts: denominationCounts(pending.denominations ?? {}), amount: pending.amount, to: pending.to, receivedBy: pending.receivedBy, reference: pending.reference, reason: pending.reason,
              error: e.fields?.file ? 'It was not saved: take the photo of the slip again.' : e.message,
            });
            setSheet(true);
          }
        },
      }),
    );
  const drop = (after?: () => void) =>
    dispatch(collectRequests.dropDeposit(undefined, {
      onSuccess: () => {
        toast.show('Look at the deposits below before you deposit again', { tone: 'warning' });
        after?.();
      },
      onError: e => !isSessionError(e) && toast.show(e.message, { tone: 'danger' }),
    }));

  // The kept deposit cannot be read: there may be one, so no new one until the officer has checked the deposits.
  const unread = read.error?.code === 'PENDING_STORAGE';
  if (!cash || unread) {
    return (
      <FileGate
        title="Cash in hand"
        loading={read.loading || !read.error}
        error={read.error}
        errorTitle="Could not load the cash"
        onRetry={load}
        other={unread ? { label: 'I will check the deposits first', loading: call('dropDeposit').loading, onPress: () => drop(load) } : undefined}
      />
    );
  }

  const inHand = Math.max(0, cash.cashInHand);
  const last = cash.deposits[0];
  const refused = last?.status === 'REJECTED' && cash.cashInHand > 0 ? last : null;
  const canDeposit = cash.cashInHand > 0 && !pending;
  const startDeposit = () => {
    setRefill(null);
    setSheet(true);
  };

  return (
    <ScreenLayout
      title="Cash in hand"
      subtitle={`Collected today ${formatMoney(cash.collectedToday)}`}
      onRefresh={load}
      refreshing={read.loading}
      // Always a way on: the deposit while cash is in hand, else back to the collections.
      footer={<ActionBar actions={[canDeposit ? { label: 'Deposit cash', icon: 'banknote', onPress: startDeposit } : { label: 'Go to collections', icon: 'wallet', onPress: () => goToTab(navigation, TABS.COLLECT) }]} />}>
      {pending ? (
        <PendingSave
          what="deposit"
          line={pending.to === 'BANK' ? `Bank slip ${pending.reference ?? ''}` : 'Branch cashier'}
          warning="It may already be saved. Check it before you deposit again."
          loading={call('checkDeposit').loading}
          onCheck={check}
          onDrop={() => drop()}
          dropping={call('dropDeposit').loading}
        />
      ) : null}
      {pending ? null : canDeposit ? (
        <NextStepCard title={`Deposit ${formatMoney(inHand)}`} description={cash.cashiers.length ? 'Hand it to one of the people below at your branch, or deposit it in the bank. Count the notes with them.' : 'Deposit it in the bank and take a photo of the slip.'} />
      ) : cash.waiting > 0 ? (
        <NextStepCard state="waiting" who="Branch" title={`${formatMoney(cash.waiting)} deposited`} description="The branch counts it, then your payments are checked and approved. Pull to refresh later." />
      ) : (
        <NextStepCard state="done" title="No cash to deposit" description="Cash you collect shows here until you deposit it." />
      )}
      {refused ? (
        <Callout tone="danger" icon="xCircle" title={`${refused.checkedBy ?? 'The branch'} refused ${formatMoney(refused.amount)}`} description={[refused.note, 'The cash is counted as yours again.'].filter(Boolean).join(' · ')} />
      ) : null}
      {read.error && !read.loading ? <Callout tone="warning" icon="alert" title="Could not refresh" description={read.error.message} action={{ label: 'Retry', onPress: load }} /> : null}

      <Card>
        <View style={{ gap: rs(8) }}>
          <AppText variant="caps" tone="muted">You hold</AppText>
          <AppText variant="display" num>{formatMoney(inHand)}</AppText>
          <MeterBar percent={cash.limit ? Math.min(100, (inHand / cash.limit) * 100) : 0} />
          <AppText variant="xs" tone="muted" num>{`Limit ${formatMoney(cash.limit)}`}</AppText>
          {cash.fromEarlierDays > 0 ? <AppText variant="sm" tone="warning" bold num>{`${formatMoney(cash.fromEarlierDays)} is from earlier days`}</AppText> : null}
          {cash.waiting > 0 ? <AppText variant="sm" tone="muted" num>{`${formatMoney(cash.waiting)} deposited, the branch has not counted it yet`}</AppText> : null}
        </View>
        {/* The day's cash book, only when something was taken or deposited today (64 `depositedToday`, 27 Dec 2026). */}
        {cash.collectedToday > 0 || (cash.depositedToday ?? 0) > 0 ? (
          <StatRow items={[{ label: 'Taken today', value: formatMoney(cash.collectedToday) }, ...(cash.depositedToday === undefined ? [] : [{ label: 'Deposited today', value: formatMoney(cash.depositedToday) }])]} />
        ) : null}
      </Card>
      <Card padded={false}>
        <ListRow icon="receipt" title="My receipts" subtitle="What you took, and whose turn each receipt is" onPress={() => navigation.navigate(MFI_ROUTES.MY_RECEIPTS)} />
      </Card>
      {cash.overLimit ? <Callout tone="warning" icon="alert" title="Above your cash limit" description="Deposit it soon. You can still collect." /> : null}
      {cash.cashInHand < 0 ? (
        <Callout tone="warning" icon="alert" title={`${formatMoney(-cash.cashInHand)} more deposited than your receipts`} description="A receipt was reversed after its cash was deposited. The right receipt must be made." />
      ) : null}

      {cash.approvals && (cash.approvals.toCheck.count || cash.approvals.toApprove.count) ? (
        <SectionCard title="Waiting for the branch" icon="hourglass" titleStyle="bold">
          <KeyValueList
            items={[
              { label: 'The collection officer checks', value: `${formatMoney(cash.approvals.toCheck.amount)} · ${cash.approvals.toCheck.count} ${cash.approvals.toCheck.count === 1 ? 'payment' : 'payments'}` },
              { label: 'The branch manager approves', value: `${formatMoney(cash.approvals.toApprove.amount)} · ${cash.approvals.toApprove.count} ${cash.approvals.toApprove.count === 1 ? 'payment' : 'payments'}` },
            ]}
          />
          <AppText variant="xs" tone="muted">Cash and UPI you collected show as paid only after this. Cash is checked once its deposit is verified.</AppText>
        </SectionCard>
      ) : null}

      {canDeposit ? (
        <SectionCard title="Who takes the cash" icon="users" titleStyle="bold" flush>
          {cash.cashiers.map((c, i) => (
            <ListRow key={c.id} divider={i > 0} icon="user" title={c.name} subtitle={c.role} />
          ))}
          <ListRow divider={!!cash.cashiers.length} icon="banknote" title="Bank" subtitle="With the slip number and a photo of the slip" />
        </SectionCard>
      ) : null}

      <SectionCard title="Deposits" icon="banknote" titleStyle="bold" meta={cash.deposits.length ? `last ${cash.deposits.length}` : undefined} flush>
        {cash.deposits.map((d, i) => {
          const chip = STATUS[d.status] ?? STATUS.PENDING;
          const path = ENDPOINTS.DEPOSIT_SLIP(d.id);
          return (
            <View key={d.id} style={{ padding: rs(14), gap: rs(4), borderTopWidth: i ? 1 : 0, borderTopColor: themeColor.borderSubtle }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: rs(8) }}>
                <AppText variant="body" bold num style={{ flex: 1 }}>{formatMoney(d.amount)}</AppText>
                <StatusChip size="sm" label={chip.label} tone={chip.tone} icon={chip.icon} keepCase />
              </View>
              <AppText variant="xs" tone="muted">
                {[d.depositNo, fromApiDate(d.depositedAt), d.to === 'BANK' ? `Bank slip ${d.reference ?? ''}` : d.receivedBy?.name].filter(Boolean).join(' · ')}
              </AppText>
              {d.status === 'REJECTED' ? <AppText variant="xs" tone="danger" bold>{[d.checkedBy, d.note].filter(Boolean).join(': ')}</AppText> : null}
              {d.reason ? <AppText variant="xs" tone="muted">{`${formatMoney(d.left)} kept: ${d.reason}`}</AppText> : null}
              {d.hasSlip ? <AppButton size="sm" variant="ghost" icon="image" title="View the slip" loading={opening === path} onPress={() => open(path, `Slip-${d.depositNo}`)} /> : null}
            </View>
          );
        })}
        {!cash.deposits.length ? <EmptyState icon="banknote" title="No deposits yet" description="Cash you deposit shows here." /> : null}
      </SectionCard>

      <DepositSheet
        visible={sheet}
        onClose={why => {
          setSheet(false);
          if (why) toast.show(why, { tone: 'warning' });
        }} cash={cash} initial={refill} onSaved={onSaved} />
    </ScreenLayout>
  );
};

export default CashScreen;
