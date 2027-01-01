import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { RefreshControl, SectionList, View } from 'react-native';
import { useFocusEffect, useNavigation, useRoute } from '@react-navigation/native';
import { AppButton, AppIcon, AppText, Callout, Card, ChipGroup, EmptyState, MeterBar, ScreenLayout, SearchBar, SkeletonList, Handoff, StatusChip, TabHeader } from '../../../../common/components';
import { MFI_ROUTES } from '../../../../common/utils/const';
import { formatMoney } from '../../../../common/utils/format';
import { useTheme } from '../../../../common/utils/provider/themeProvider';
import { fromApiDate } from '../../../../reduxSaga/Helper/common/apiHelper';
import { collectRequests } from '../../../../reduxSaga/Slice/collect/collectSlice';
import { CollectionItem, CollectView } from '../../../../reduxSaga/TypeRequest/collect';
import { meetingTickets } from '../../../../reduxSaga/Helper/collect/collectHelper';
import { PROMISE_TONE, autopayChip, promiseLabel } from '../chips';
import MeetingTicket from '../MeetingTicket';
import CallButton from '../../CallButton';
import { useCollectApi } from '../../useStageApi';
import { useAppSelector } from '../../../../reduxSaga/Store';
import { EMPTY, VIEWS, byCenter } from './const';
import { getStyles } from './styles';

const FILL = { flex: 1 };

const SEARCH_DELAY_MS = 350;

/**
 * Collect tab (59): today's money, cash in hand (64), today's center meetings and the next 7 days (69), and the loans to collect from,
 * by center. Route param `view` opens a filter.
 */
const CollectScreen = () => {
  const navigation = useNavigation<any>();
  const params = useRoute<any>().params as { view?: CollectView; followUps?: boolean; q?: string } | undefined;
  const asked = params?.view;
  // More > Follow-ups: of the overdue list only the loans with a promise that is not kept yet.
  const [followUps, setFollowUps] = useState(!!params?.followUps);
  const { theme: { themeColor } } = useTheme();
  const s = getStyles(themeColor);
  const { dispatch, collect, call } = useCollectApi();
  const read = call('fetchCollections');
  const [view, setView] = useState<CollectView>(asked ?? 'today');
  const [query, setQuery] = useState('');
  /** The search text came with the route, not from typing: it loads at once. */
  const asIs = useRef(false);
  /** The view the stored list was asked for; another one is still loading. */
  const [shown, setShown] = useState<CollectView | null>(null);
  const q = query.trim();

  // The tab stays mounted: every visit with new params sets the view and the Follow-ups filter again.
  useEffect(() => {
    if (asked) setView(asked);
    setFollowUps(!!params?.followUps);
    // Home's "Overdue by group" opens the list on that group.
    if (params?.q !== undefined) {
      asIs.current = true;
      setQuery(params.q);
    }
  }, [asked, params]);

  const load = useCallback(() => {
    dispatch(collectRequests.fetchCollections({ view, q: q || undefined }, { onSuccess: () => setShown(view) }));
  }, [dispatch, view, q]);
  const refresh = () => {
    load();
    dispatch(collectRequests.fetchCash());
    dispatch(collectRequests.fetchMeetings());
  };
  const latest = useRef(load);
  latest.current = load;
  useFocusEffect(
    useCallback(() => {
      latest.current();
      dispatch(collectRequests.fetchCash());
      dispatch(collectRequests.fetchMeetings());
      // `view` loads at once, typing waits below.
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [dispatch, view]),
  );
  const typed = useRef(false);
  useEffect(() => {
    if (!typed.current) {
      typed.current = true;
      return;
    }
    if (asIs.current) {
      asIs.current = false;
      latest.current();
      return;
    }
    const t = setTimeout(() => latest.current(), SEARCH_DELAY_MS);
    return () => clearTimeout(t);
  }, [q]);

  const data = collect.collections;
  const list = data && shown === view ? data : null;
  const onlyPromised = followUps && view === 'overdue';
  const sections = useMemo(
    () => byCenter((list?.items ?? []).filter(i => !onlyPromised || (!!i.promise && i.promise.status !== 'KEPT'))),
    [list, onlyPromised],
  );
  // The branch reads the same list (Running loans, Overdue): the agent's own cash and receipts are not theirs.
  const branch = useAppSelector(st => st.branch.menu?.home === 'BRANCH');
  const cash = branch ? null : collect.cash;
  const sum = data?.summary;
  const meetings = collect.meetings;
  const tickets = useMemo(() => meetingTickets(meetings), [meetings]);
  const todayTickets = tickets.filter(t => t.today);
  const nextTickets = tickets.filter(t => !t.today);
  const openMeeting = (centerId: number) => navigation.navigate(MFI_ROUTES.CENTER_MEETING, { centerId });
  /** 73 opens on the loan, which has the choices (followupKinds) and the promise rules. */
  const followUp = (loanId: number, kind: 'CALL' | 'VISIT') => navigation.navigate(MFI_ROUTES.LOAN_ACCOUNT, { loanId, followUp: kind });

  const row = (item: CollectionItem, last: boolean) => {
    const due = item.overdue + item.dueToday;
    const autopay = autopayChip(item.autopay);
    return (
      <Card padded={false} style={last ? s.lastRow : undefined} onPress={() => navigation.navigate(MFI_ROUTES.LOAN_ACCOUNT, { loanId: item.loanId })}>
        <View style={s.row}>
          <View style={s.titleWrap}>
            <AppText variant="body" bold numberOfLines={1}>{item.name}</AppText>
            <AppText variant="xs" tone="muted" numberOfLines={1}>{[item.group, item.loanNo].filter(Boolean).join(' · ')}</AppText>
            <View style={s.chips}>
              {item.paidToday > 0 ? <StatusChip size="sm" keepCase label={`Paid ${formatMoney(item.paidToday)} today`} tone="success" icon="check" /> : null}
              {item.daysLate > 0 ? <StatusChip size="sm" keepCase label={`${item.daysLate} days late`} tone="danger" icon="alert" /> : null}
              {item.promise ? <StatusChip size="sm" keepCase icon="calendar" label={promiseLabel(item.promise)} tone={PROMISE_TONE[item.promise.status]} /> : null}
              {autopay ? <StatusChip size="sm" keepCase {...autopay} /> : null}
              {item.pendingAmount ? <StatusChip size="sm" keepCase label={`Received ${formatMoney(item.pendingAmount)} · pending`} tone="warning" icon="clock" /> : null}
            </View>
            {view === 'overdue' ? (
              <AppText variant="xs" tone="muted" numberOfLines={2}>
                {[item.lastPaidAt ? `Last paid ${fromApiDate(item.lastPaidAt)}` : 'Nothing paid yet', item.lastFollowup ? `${item.lastFollowup.label} · ${fromApiDate(item.lastFollowup.at)}` : null].filter(Boolean).join(' · ')}
              </AppText>
            ) : null}
          </View>
          <View style={s.right}>
            <AppText variant="h" num tone={item.overdue > 0 ? 'danger' : 'default'}>{formatMoney(due || item.nextAmount || 0)}</AppText>
            <AppText variant="caption" tone="muted">{due ? 'to collect' : item.nextDueDate ? `on ${fromApiDate(item.nextDueDate)}` : ''}</AppText>
            {item.phone ? <CallButton phone={item.phone} hours={data?.contact} onCalled={due ? () => followUp(item.loanId, 'CALL') : undefined} /> : null}
            {view === 'overdue' && due ? <AppButton size="sm" variant="ghost" icon="pen" title="Record" onPress={() => followUp(item.loanId, 'VISIT')} /> : null}
          </View>
        </View>
      </Card>
    );
  };

  const top = (
    <View style={s.top}>
      {sum ? (
        <Card style={s.card}>
          <AppText variant="caps" tone="muted">Collected today</AppText>
          <View style={s.baseline}>
            <AppText variant="title" num>{formatMoney(sum.collectedToday)}</AppText>
            <AppText variant="sm" tone="muted" num>{`Cash ${formatMoney(sum.cash)} · UPI ${formatMoney(sum.upi)}`}</AppText>
          </View>
          <View style={s.between}>
            <AppText variant="sm" num>Due today <AppText variant="sm" bold num>{formatMoney(sum.dueToday)}</AppText></AppText>
            <AppText variant="sm" num tone={sum.overdue > 0 ? 'danger' : 'default'}>Overdue <AppText variant="sm" bold num tone={sum.overdue > 0 ? 'danger' : 'default'}>{formatMoney(sum.overdue)}</AppText></AppText>
          </View>
        </Card>
      ) : null}
      {cash ? (
        <Card style={s.card} onPress={() => navigation.navigate(MFI_ROUTES.CASH)}>
          <View style={s.between}>
            <View style={s.inline}>
              <AppIcon name="wallet" size={18} color={themeColor.textMuted} />
              <AppText variant="h2">Cash in hand</AppText>
            </View>
            <AppText variant="xs" tone="muted" num>{`limit ${formatMoney(cash.limit)}`}</AppText>
          </View>
          <View style={s.between}>
            <AppText variant="h" num tone={cash.overLimit ? 'danger' : 'default'}>{formatMoney(Math.max(0, cash.cashInHand))}</AppText>
            <AppIcon name="chevRight" size={18} color={themeColor.textSubtle} />
          </View>
          <MeterBar percent={cash.limit ? Math.min(100, (Math.max(0, cash.cashInHand) / cash.limit) * 100) : 0} />
          {cash.overLimit ? <AppText variant="xs" bold tone="danger">Above the limit: deposit it soon</AppText> : null}
        </Card>
      ) : null}
      {/* 69 as tickets with the three amounts. No meeting today: the place is not left empty, the next ones stand there. */}
      {todayTickets.length ? (
        <View style={s.meetings}>
          <AppText variant="caps" tone="muted">Today’s meetings</AppText>
          {todayTickets.map(t => <MeetingTicket key={t.centerId} wide ticket={t} onPress={() => openMeeting(t.centerId)} />)}
        </View>
      ) : null}
      {nextTickets.length ? (
        <View style={s.meetings}>
          <AppText variant="caps" tone="muted">Next meetings</AppText>
          {nextTickets.map(t => <MeetingTicket key={t.centerId} wide ticket={t} onPress={() => openMeeting(t.centerId)} />)}
        </View>
      ) : meetings?.upcoming.length && !meetings.others ? (
        // An older server sends no `others`: the plain list of the next 7 days.
        <View style={s.meetings}>
          <AppText variant="caps" tone="muted">Next 7 days</AppText>
          {meetings.upcoming.map(m => (
            <Card key={`${m.centerId}-${m.date}`} padded={false} onPress={() => openMeeting(m.centerId)}>
              <View style={s.row}>
                <View style={s.titleWrap}>
                  <AppText variant="sm" bold numberOfLines={1}>{m.name}</AppText>
                  {m.note ? <AppText variant="xs" tone="muted" numberOfLines={2}>{m.note}</AppText> : null}
                </View>
                <AppText variant="xs" tone="muted" num>{`${fromApiDate(m.date)} · ${m.time}`}</AppText>
              </View>
            </Card>
          ))}
        </View>
      ) : null}
      <View style={s.links}>
        <AppButton size="sm" variant="secondary" icon="alert" title="Overdue list" containerStyle={s.link} onPress={() => setView('overdue')} />
        {branch ? null : <AppButton size="sm" variant="secondary" icon="receipt" title="My receipts" containerStyle={s.link} onPress={() => navigation.navigate(MFI_ROUTES.MY_RECEIPTS)} />}
      </View>
      <ChipGroup scroll value={view} onChange={v => setView(v as CollectView)} options={VIEWS.map(v => ({ ...v, count: data?.counts[v.value] }))} />
      <SearchBar value={query} onChangeText={setQuery} placeholder="Name, loan number, group or center" />
      {onlyPromised ? (
        <Callout tone="info" icon="calendar" title="Follow-ups" description="Only loans with a promise to pay that is not kept yet." action={{ label: 'Show the whole overdue list', onPress: () => setFollowUps(false) }} />
      ) : null}
      {view === 'overdue' && data ? (
        <AppText variant="xs" tone="muted" num>{Object.entries(data.late).map(([days, n]) => `${days} days: ${n}`).join(' · ')}</AppText>
      ) : null}
      {read.error && !read.loading ? (
        <Callout tone={read.error.status === 0 ? 'warning' : 'danger'} icon="alert" title="Could not load the list" description={read.error.message} action={{ label: 'Retry', onPress: load }} />
      ) : null}
    </View>
  );

  return (
    <ScreenLayout
      scroll={false}
      header={
        <TabHeader eyebrow={data ? fromApiDate(data.today) : 'Repayment'} title={branch ? (view === 'overdue' ? 'Overdue' : 'Running loans') : 'Collect'} icon="wallet" />
      }>
      <Handoff style={FILL}>
      <SectionList
        sections={sections}
        keyExtractor={i => String(i.loanId)}
        stickySectionHeadersEnabled={false}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={s.list}
        ListHeaderComponent={top}
        renderSectionHeader={({ section }) => (
          <View style={s.section}>
            <AppText variant="caps" tone="muted" numberOfLines={1} style={s.sectionTitle}>{section.title}</AppText>
            <AppText variant="caption" tone="muted" num>{section.money ?? section.time}</AppText>
          </View>
        )}
        renderItem={({ item, index, section }) => row(item, index === section.data.length - 1)}
        ListEmptyComponent={
          !list ? (
            read.error ? null : <SkeletonList count={4} />
          ) : (
            <EmptyState icon={q ? 'search' : 'checkCircle'} title={q ? 'No match' : EMPTY[view].title} description={q ? 'Try another name or number.' : EMPTY[view].description} />
          )
        }
        ListFooterComponent={list && list.more > 0 ? <AppText variant="xs" tone="muted" align="center">{`${list.more} more loans: search to find them`}</AppText> : null}
        refreshControl={<RefreshControl refreshing={read.loading && !!list} onRefresh={refresh} tintColor={themeColor.appColor} colors={[themeColor.appColor]} />}
      />
      </Handoff>
    </ScreenLayout>
  );
};

export default CollectScreen;
