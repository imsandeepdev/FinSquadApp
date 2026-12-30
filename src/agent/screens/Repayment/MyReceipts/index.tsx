import React, { useCallback, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { AppButton, AppIcon, AppText, BottomSheet, Callout, Card, EmptyState, ListRow, ScreenLayout, SectionCard, SegmentedControl, SkeletonList, StatusChip } from '../../../../common/components';
import { responsiveSize as rs } from '../../../../common/res';
import { MFI_ROUTES } from '../../../../common/utils/const';
import { formatMoney } from '../../../../common/utils/format';
import { useTheme } from '../../../../common/utils/provider/themeProvider';
import { dayText, receiptWay, shiftDay, TURN_TEXT } from '../../../../reduxSaga/Helper/collect/collectHelper';
import { collectRequests } from '../../../../reduxSaga/Slice/collect/collectSlice';
import { OwnReceipt, ReceiptsQuery } from '../../../../reduxSaga/TypeRequest/collect';
import FileGate from '../../Onboarding/FileGate';
import { useCollectApi } from '../../useStageApi';
import StatRow from '../StatRow';

const VIEWS = [{ label: 'By day', value: 'day' }, { label: 'Waiting', value: 'waiting' }];

/**
 * My receipts (87): the cash and UPI this officer took, of one day or all that the branch has not approved yet, and whose turn each
 * one is. A tap shows the way of that receipt: you took it, you deposit it, the branch counts it, it is checked, approved, Paid.
 */
const MyReceiptsScreen = () => {
  const { theme: { themeColor: c } } = useTheme();
  const navigation = useNavigation<any>();
  const { dispatch, collect, call } = useCollectApi();
  const [query, setQuery] = useState<ReceiptsQuery>({});
  const [open, setOpen] = useState<OwnReceipt | null>(null);
  const read = call('fetchReceipts');
  const stored = collect.receipts;
  // The store has one place for 87 and other screens ask for the waiting list too: only the answer to this screen's question is shown.
  const data = stored && (query.view === 'waiting' ? stored.view === 'waiting' : stored.view === 'day' && stored.day === (query.day ?? stored.today)) ? stored : null;

  const load = useCallback(() => {
    dispatch(collectRequests.fetchReceipts(query));
  }, [dispatch, query]);
  useFocusEffect(load);

  if (!stored) return <FileGate title="My receipts" loading={read.loading || !read.error} error={read.error} errorTitle="Could not load the receipts" onRetry={load} />;

  const waitingView = query.view === 'waiting';
  // The day arrows and the two views stay while another answer loads; the figures wait for their own answer.
  const { today } = stored;
  const day = query.day ?? today;
  const atToday = day >= today;
  const w = (data ?? stored).waiting;
  const turns = !data ? [] : ([['DEPOSIT', w.deposit], ['COUNT', w.count], ['CHECK', w.check], ['APPROVE', w.approve]] as const).filter(([, v]) => v.count > 0);

  return (
    <ScreenLayout title="My receipts" subtitle={waitingView ? 'Not approved by the branch yet' : dayText(day)} onRefresh={load} refreshing={read.loading}>
      <SegmentedControl small options={VIEWS} value={waitingView ? 'waiting' : 'day'} onChange={v => setQuery(v === 'waiting' ? { view: 'waiting' } : {})} />
      {read.error && !read.loading ? <Callout tone="warning" icon="alert" title="Could not refresh" description={read.error.message} action={{ label: 'Retry', onPress: load }} /> : null}

      {waitingView ? null : (
        <View style={styles.days}>
          <Pressable accessibilityRole="button" accessibilityLabel="Day before" hitSlop={8} onPress={() => setQuery({ day: shiftDay(day, -1) })}>
            <AppIcon name="chevLeft" size={22} color={c.primaryText} />
          </Pressable>
          <AppText variant="body" bold num>{day === today ? `Today · ${dayText(day)}` : dayText(day)}</AppText>
          {/* A day still to come has no receipts (and the server refuses it): the arrow is off at today. */}
          <Pressable accessibilityRole="button" accessibilityLabel="Day after" accessibilityState={{ disabled: atToday }} disabled={atToday} hitSlop={8} onPress={() => setQuery(shiftDay(day, 1) >= today ? {} : { day: shiftDay(day, 1) })}>
            <AppIcon name="chevRight" size={22} color={atToday ? c.borderStrong : c.primaryText} />
          </Pressable>
        </View>
      )}

      {!data ? (read.loading ? <SkeletonList count={3} avatar={false} /> : null) : (
      <>
      <Card padded={false}>
        <View style={styles.total}>
          <AppText variant="caps" tone="muted">{waitingView ? 'Waiting for the branch' : 'Taken this day'}</AppText>
          <AppText variant="display" num>{formatMoney(data.total.amount)}</AppText>
          <AppText variant="xs" tone="muted" num>{`${data.total.count} ${data.total.count === 1 ? 'receipt' : 'receipts'}`}</AppText>
        </View>
        <StatRow items={[{ label: 'Cash', value: formatMoney(data.total.cash) }, { label: 'UPI', value: formatMoney(data.total.upi) }]} />
      </Card>

      {turns.length ? (
        <SectionCard title="Whose turn" icon="hourglass" titleStyle="bold" flush>
          {turns.map(([turn, v], i) => (
            <ListRow
              key={turn}
              divider={i > 0}
              icon={turn === 'DEPOSIT' ? 'banknote' : 'clock'}
              tone={turn === 'DEPOSIT' ? 'warning' : 'neutral'}
              title={TURN_TEXT[turn]}
              subtitle={`${v.count} ${v.count === 1 ? 'receipt' : 'receipts'}`}
              right={<AppText variant="sm" bold num>{formatMoney(v.amount)}</AppText>}
              onPress={turn === 'DEPOSIT' ? () => navigation.navigate(MFI_ROUTES.CASH) : undefined}
            />
          ))}
        </SectionCard>
      ) : null}

      <SectionCard title="Receipts" icon="receipt" titleStyle="bold" flush meta={data.items.length ? String(data.items.length) : undefined}>
        {data.items.map((r, i) => {
          const reversed = r.status === 'REVERSED';
          return (
            <ListRow
              key={r.id}
              divider={i > 0}
              icon={reversed ? 'xCircle' : r.turn ? 'clock' : 'checkCircle'}
              tone={reversed ? 'danger' : r.turn ? 'warning' : 'success'}
              title={r.name}
              subtitle={[r.receiptNo, r.mode, r.group].filter(Boolean).join(' · ')}
              right={
                <View style={styles.right}>
                  <AppText variant="sm" bold num style={reversed ? styles.struck : undefined}>{formatMoney(r.amount)}</AppText>
                  <StatusChip size="sm" keepCase label={reversed ? 'Reversed' : r.turn ? TURN_TEXT[r.turn] : 'Paid'} tone={reversed ? 'danger' : r.turn ? 'warning' : 'success'} />
                </View>
              }
              onPress={() => setOpen(r)}
            />
          );
        })}
        {!data.items.length ? <EmptyState icon="receipt" title={waitingView ? 'Nothing waits for the branch' : 'No receipt on this day'} description="Cash and UPI you take show here." /> : null}
      </SectionCard>
      </>
      )}

      <BottomSheet
        visible={!!open}
        onClose={() => setOpen(null)}
        title={open ? `${formatMoney(open.amount)} · ${open.name}` : ''}
        meta={open?.receiptNo}
        footer={open ? (
          <AppButton
            size="lg"
            variant="secondary"
            title="Open the loan"
            onPress={() => {
              const loanId = open.loanId;
              setOpen(null);
              navigation.navigate(MFI_ROUTES.LOAN_ACCOUNT, { loanId });
            }}
          />
        ) : undefined}>
        {open?.status === 'REVERSED' ? <Callout tone="danger" icon="xCircle" title="This receipt was reversed" description="The office took it back. It is not counted." /> : null}
        {open && open.status !== 'REVERSED' ? receiptWay(open).map((step, i) => (
          <View key={step.label} style={styles.step}>
            <View style={[styles.dot, { backgroundColor: step.state === 'done' ? c.tone.success.solid : step.state === 'now' ? c.appColor : c.surface3 }]}>
              {step.state === 'done' ? <AppIcon name="check" size={14} color={c.white} strokeWidth={3} /> : <AppText variant="xs" bold num tone={step.state === 'now' ? 'default' : 'muted'} style={step.state === 'now' ? { color: c.white } : undefined}>{i + 1}</AppText>}
            </View>
            <View style={styles.stepText}>
              <AppText variant="sm" bold={step.state === 'now'} tone={step.state === 'later' ? 'muted' : 'default'}>{step.label}</AppText>
              {step.note ? <AppText variant="xs" tone="muted" num>{step.note}</AppText> : null}
            </View>
          </View>
        )) : null}
      </BottomSheet>
    </ScreenLayout>
  );
};

const styles = StyleSheet.create({
  days: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: rs(4) },
  total: { padding: rs(14), gap: rs(2) },
  right: { alignItems: 'flex-end', gap: rs(4) },
  struck: { textDecorationLine: 'line-through' },
  step: { flexDirection: 'row', alignItems: 'flex-start', gap: rs(12), paddingVertical: rs(8) },
  dot: { width: rs(26), height: rs(26), borderRadius: rs(13), alignItems: 'center', justifyContent: 'center' },
  stepText: { flex: 1, gap: rs(2) },
});

export default MyReceiptsScreen;
