import React, { useCallback, useEffect, useRef, useState } from 'react';
import { View } from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { useAppSelector } from '../../../../reduxSaga/Store';
import {
  ActionBar, AppButton, AppText, Callout, Card, EmptyState, ScreenLayout, SearchBar, SegmentedControl, SkeletonList, StatusChip,
} from '../../../../common/components';
import { MFI_ROUTES } from '../../../../common/utils/const';
import { responsiveSize as rs } from '../../../../common/res';
import { fromApiDate } from '../../../../reduxSaga/Helper/common/apiHelper';
import { formatMoney } from '../../../../common/utils/format';
import { payoutRequests } from '../../../../reduxSaga/Slice/payout/payoutSlice';
import { PayoutItem, PayoutTab } from '../../../../reduxSaga/TypeRequest/payout';
import { goToTab, STEP, TABS, TOTAL_STAGES } from '../../const';
import { usePayoutApi } from '../../useStageApi';

const WITH: Record<string, string> = { operations: 'With Operations', credit: 'With the credit team', customer: 'With the customer', bank: 'With the bank' };
const SEARCH_DELAY_MS = 350;

/** Payouts (58): every approved loan of the officer and where its money is. A row of the officer's opens the papers. */
const PayoutsScreen = () => {
  const navigation = useNavigation<any>();
  const branch = useAppSelector(st => st.branch.menu?.home === 'BRANCH');
  const { dispatch, payout, call } = usePayoutApi();
  const read = call('fetchPayouts');
  const [tab, setTab] = useState<PayoutTab>('pending');
  const [query, setQuery] = useState('');
  const q = query.trim();
  // The list in the store belongs to the query that was answered last.
  const [shown, setShown] = useState<string | null>(null);

  const load = useCallback(() => {
    dispatch(payoutRequests.fetchPayouts({ status: tab, q: q || undefined }, { onSuccess: () => setShown(tab) }));
  }, [dispatch, tab, q]);
  useFocusEffect(useCallback(() => load(), [tab])); // eslint-disable-line react-hooks/exhaustive-deps
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    const t = setTimeout(load, SEARCH_DELAY_MS);
    return () => clearTimeout(t);
    // Only typing waits; a tab change loads at once.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q]);

  const list = shown === tab ? payout.payouts : null;
  const open = (p: PayoutItem) =>
    p.loanAccountId
      ? navigation.navigate(MFI_ROUTES.LOAN_ACCOUNT, { loanId: p.loanAccountId })
      : navigation.navigate(MFI_ROUTES.PRE_DISBURSEMENT, { customerId: p.customerId });

  // Next step: the officer's own pending papers first; with none, the money is with others and collections is what is left.
  const todo = tab === 'pending' ? list?.items.find(p => p.owner === 'officer' && p.state !== 'PAID') : undefined;

  return (
    <ScreenLayout
      title="Disburse status"
      // The branch reads the same list from its menu ("Disbursement status"): the agent's Home and Collect are not theirs, Back is.
      footer={branch ? undefined :
        <ActionBar
          layout="row"
          actions={[
            { label: 'Home', icon: 'home', onPress: () => goToTab(navigation, TABS.HOME) },
            todo
              ? { label: `Open ${todo.name.split(' ')[0]}’s papers`, onPress: () => open(todo) }
              : { label: 'Go to collections', icon: 'banknote', onPress: () => goToTab(navigation, TABS.COLLECT) },
          ]}
        />
      }
      subtitle={`Steps ${STEP.predisb}–${STEP.disburse} of ${TOTAL_STAGES} · Operations pays the loan`}
      onRefresh={load}
      refreshing={read.loading && !!list}>
      <SegmentedControl
        options={[
          { label: `Pending${list && !q ? ` · ${list.counts.pending}` : ''}`, value: 'pending' },
          { label: `Completed${list && !q ? ` · ${list.counts.completed}` : ''}`, value: 'completed' },
        ]}
        value={tab}
        onChange={v => setTab(v as PayoutTab)}
      />
      <SearchBar value={query} onChangeText={setQuery} placeholder="Customer, application, group or center" />
      {/* While searching, the server's totals cover only what matches. */}
      {list && !q ? (
        <AppText variant="sm" tone="muted" num>
          {tab === 'pending' ? `${formatMoney(list.pendingAmount)} still to be paid` : `Today ${list.today.count} · ${formatMoney(list.today.amount)}`}
        </AppText>
      ) : null}
      {read.error && !read.loading ? (
        <Callout tone={read.error.status === 0 ? 'warning' : 'danger'} icon="alert" title="Could not load the payouts" description={read.error.message} action={{ label: 'Retry', onPress: load }} />
      ) : null}
      {!list ? (read.error ? null : <SkeletonList count={3} />) : null}
      {list && !list.items.length ? (
        <EmptyState icon="banknote" title={q ? 'No match' : tab === 'pending' ? 'No payouts waiting' : 'No payouts yet'} description={q ? 'Try another name or number.' : 'A loan comes here after credit approves it.'} />
      ) : null}
      {list?.items.map(p => {
        const mine = p.owner === 'officer';
        return (
          <Card key={`${p.customerId}-${p.applicationNo}`} onPress={() => open(p)}>
            <View style={{ flexDirection: 'row', gap: rs(12) }}>
              <View style={{ flex: 1 }}>
                <AppText variant="body" bold numberOfLines={1}>{p.name}</AppText>
                <AppText variant="xs" tone="muted" numberOfLines={1}>{[p.applicationNo, p.group, p.center].filter(Boolean).join(' · ')}</AppText>
              </View>
              <AppText variant="h" num>{formatMoney(p.netAmount)}</AppText>
            </View>
            <AppText variant="xs" style={{ marginVertical: rs(8) }}>{p.state === 'PAID' ? [p.text, fromApiDate(p.paidAt)].filter(Boolean).join(' · ') : p.text}</AppText>
            {p.state === 'PAID' ? (
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                <StatusChip size="sm" label="Paid" tone="success" icon="check" />
                {p.loanAccountId ? <AppButton size="sm" variant="tonal" title="Open the loan" onPress={() => open(p)} /> : null}
              </View>
            ) : mine ? (
              <AppButton size="sm" variant="tonal" title="Open the papers" onPress={() => open(p)} />
            ) : (
              <StatusChip size="sm" label={WITH[p.owner ?? ''] ?? 'In progress'} tone="warning" icon="clock" keepCase />
            )}
          </Card>
        );
      })}
    </ScreenLayout>
  );
};

export default PayoutsScreen;
