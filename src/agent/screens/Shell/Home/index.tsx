import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { View } from 'react-native';
import { useFocusEffect, useNavigation, useRoute } from '@react-navigation/native';
import { AppText, BottomSheet, Callout, ListCard, ScreenLayout } from '../../../../common/components';
import { MFI_ROUTES } from '../../../../common/utils/const';
import { isNetworkError } from '../../../../reduxSaga/Helper/common/apiHelper';
import { callState } from '../../../../reduxSaga/Slice/common/apiStatus';
import { homeRequests } from '../../../../reduxSaga/Slice/home/homeSlice';
import { useAppDispatch, useAppSelector } from '../../../../reduxSaga/Store';
import { TABS, goToTab } from '../../const';
import { MeetingTicket, meetingTickets } from '../../../../reduxSaga/Helper/collect/collectHelper';
import { STEP } from '../../const';
import CenterSheet from '../../Repayment/CenterSheet';
import { useOpenCustomer } from '../useOpenCustomer';
import AttentionCard from './AttentionCard';
import CentersRail from './CentersRail';
import CollectionCard from './CollectionCard';
import Hero from './Hero';
import HeroStats, { HeroChips } from './HeroStats';
import HomeSkeleton from './HomeSkeleton';
import LifecycleGrid from './LifecycleGrid';
import QuickActions from './QuickActions';
import SectionHead from './SectionHead';
import { CashWithMe, FollowToday, LoansCard, OverdueGroups, TicketRail } from './Today';
import WaitingToSync from './WaitingToSync';
import { Target, WAITING_TOTAL } from './const';
import { styles } from './styles';
import { STAGE_TARGETS, attentionItems, clock, groupsAndMembers, heroStats, meetingText, nextCenter, openMeetings, stageCounts } from './view';

/**
 * Home tab: the field officer's day from one call (74), read when the tab opens, on return and on refresh. A failed refresh keeps the
 * last numbers ("Offline"); a part that comes null (the role cannot see money) is left out, never shown as ₹0.
 * In order (27 Dec 2026): today's money, the meetings as tickets (a tap opens the center sheet), the quick actions, Cash with me,
 * Do today, Overdue by group, To call or visit today, Loans and disbursement, My centers and the customers by step.
 * `promises`, `week`, the efficiency figures and `activity` still come, but are not the officer's work of today: Home does not draw them. A long press on the
 * greeting (or route param `offline`) shows the offline demo with its sync queue.
 */
const HomeScreen = () => {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const dispatch = useAppDispatch();
  const user = useAppSelector(s => s.auth.user);
  const home = useAppSelector(s => s.home);
  const { openById } = useOpenCustomer();
  const read = callState(home.status, 'fetchHome');
  const [picking, setPicking] = useState(false);
  const [sheet, setSheet] = useState<MeetingTicket | null>(null);

  const load = useCallback(() => {
    dispatch(homeRequests.fetchHome());
  }, [dispatch]);
  useFocusEffect(load);

  const demoParam: boolean | undefined = route.params?.offline;
  const [demo, setDemo] = useState(!!demoParam);
  useEffect(() => {
    if (demoParam !== undefined) setDemo(demoParam);
  }, [demoParam]);
  const offline = demo || isNetworkError(read.error);

  const go = (t: Target | { customerId: number }) => ('customerId' in t ? openById(t.customerId) : 'tab' in t ? goToTab(navigation, t.tab, t.params) : navigation.navigate(t.route, t.params));
  const openQueue = () => navigation.navigate(MFI_ROUTES.SYNC_QUEUE, { offline: demo });

  const d = home.data;
  const stats = heroStats(d);
  const alerts = attentionItems(d).filter(i => i.count > 0);
  const today = openMeetings(d);
  const first = today[0];
  const firstAt = first && clock(first.time);
  const later = first ? undefined : nextCenter(d);
  const laterAt = later?.nextMeeting && clock(later.nextMeeting.time);
  const groupCenters = (d?.centers ?? []).filter(c => c.canCreateGroup);
  const tickets = useMemo(() => meetingTickets(d?.meetings), [d?.meetings]);

  return (
    <ScreenLayout
      inkStatusBar
      onRefresh={load}
      refreshing={read.loading && !!d}
      header={<Hero user={user} unread={d?.notifications?.unread ?? 0} onOpenNotifications={() => navigation.navigate(MFI_ROUTES.NOTIFICATIONS)} offline={offline} waiting={demo ? WAITING_TOTAL : null} onToggleOffline={() => setDemo(v => !v)} onOpenSync={openQueue} />}
      hero={
        <HeroStats
          items={stats}
          onPress={i => go(stats[i].to)}
          pill={firstAt ? { label: `${today.length} ${today.length === 1 ? 'meeting' : 'meetings'} · ${firstAt.time} ${firstAt.meridiem}`, onPress: () => goToTab(navigation, TABS.COLLECT) } : undefined}
          next={
            first && firstAt
              ? { title: `${first.name} meets at ${firstAt.time} ${firstAt.meridiem}`, subtitle: `${first.members} members · ${first.paid} of ${first.loans} paid`, action: first.status === 'STARTED' ? 'Open' : 'Start', onPress: () => navigation.navigate(MFI_ROUTES.CENTER_MEETING, { centerId: first.centerId }) }
              : later && laterAt
                ? { title: `${later.name} · ${meetingText(later)}`, subtitle: groupsAndMembers(later), action: 'Open', onPress: () => navigation.navigate(MFI_ROUTES.CENTER_DETAIL, { centerId: later.id }) }
                : undefined
          }
        />
      }
      heroCompact={<HeroChips items={stats} />}>
      {read.loading && !d ? (
        <HomeSkeleton />
      ) : (
        <>
          {read.error && !read.loading ? (
            <Callout
              tone={isNetworkError(read.error) ? 'warning' : 'danger'}
              icon={isNetworkError(read.error) ? 'wifiOff' : 'alert'}
              title={d ? 'Offline · showing the last numbers' : 'Could not load your day'}
              description={read.error.message}
              action={{ label: 'Retry', onPress: load }}
            />
          ) : null}
          <QuickActions
            items={[
              { label: 'New customer', icon: 'userPlus', primary: true, onPress: () => navigation.navigate(MFI_ROUTES.NEW_CUSTOMER) },
              { label: 'Collect', icon: 'wallet', tone: 'success', onPress: () => goToTab(navigation, TABS.COLLECT) },
              // A group is made in a center (28): pick one of the centers that may take a new group.
              { label: 'Create group', icon: 'users', tone: 'info', onPress: () => setPicking(true) },
              { label: 'Disburse status', icon: 'banknote', tone: 'warning', onPress: () => navigation.navigate(MFI_ROUTES.PAYOUTS) },
              { label: 'Sync', icon: 'sync', tone: 'review', onPress: openQueue, badge: demo ? WAITING_TOTAL : undefined },
            ]}
          />
          {d?.collection ? <CollectionCard collection={d.collection} offline={offline} onPress={() => goToTab(navigation, TABS.COLLECT)} /> : null}
          <TicketRail tickets={tickets} onOpen={setSheet} />
          {demo ? <WaitingToSync onOpenQueue={openQueue} /> : null}
          {d?.cash ? <CashWithMe cash={d.cash} onDeposit={() => navigation.navigate(MFI_ROUTES.CASH)} onWaiting={() => navigation.navigate(MFI_ROUTES.MY_RECEIPTS)} /> : null}
          {d ? <AttentionCard items={alerts} onSelect={i => go(i.to)} /> : null}
          {d?.overdue ? <OverdueGroups overdue={d.overdue} onOpen={group => goToTab(navigation, TABS.COLLECT, { view: 'overdue', q: group ?? '' })} /> : null}
          {d?.follow ? (
            <FollowToday
              follow={d.follow}
              contact={d.contact}
              onOpen={f => navigation.navigate(MFI_ROUTES.LOAN_ACCOUNT, { loanId: f.loanId })}
              // After the dialer: the loan card with the Record sheet (73) open on a call.
              onCalled={f => navigation.navigate(MFI_ROUTES.LOAN_ACCOUNT, { loanId: f.loanId, followUp: 'CALL' })}
              onSeeAll={() => goToTab(navigation, TABS.COLLECT, { view: 'overdue' })}
            />
          ) : null}
          {d ? <LoansCard d={d} onPress={() => navigation.navigate(MFI_ROUTES.PAYOUTS)} onRunning={() => go(STAGE_TARGETS[STEP.repay - 1])} /> : null}
          {d ? (
            <CentersRail
              centers={d.centers}
              onOpen={centerId => navigation.navigate(MFI_ROUTES.CENTER_DETAIL, { centerId })}
              onGroup={centerId => navigation.navigate(MFI_ROUTES.CREATE_GROUP, { centerId })}
              onNew={() => navigation.navigate(MFI_ROUTES.CENTER_FORM)}
              onSeeAll={() => goToTab(navigation, TABS.CENTERS)}
            />
          ) : null}
          <View style={styles.section}>
            <SectionHead title="Loan lifecycle" right="10 stages" onRight={() => navigation.navigate(MFI_ROUTES.JOURNEY_GUIDE)} />
            <LifecycleGrid counts={stageCounts(d)} onSelect={step => go(STAGE_TARGETS[step - 1])} />
          </View>
        </>
      )}
      <CenterSheet ticket={sheet} onClose={() => setSheet(null)} />
      <BottomSheet visible={picking} onClose={() => setPicking(false)} title="Create group" meta="Choose the center where it meets">
        {groupCenters.length ? (
          <ListCard
            items={groupCenters.map(c => ({
              title: c.name,
              subtitle: `${c.code} · ${groupsAndMembers(c)}`,
              icon: 'mapPin',
              onPress: () => {
                setPicking(false);
                navigation.navigate(MFI_ROUTES.CREATE_GROUP, { centerId: c.id });
              },
            }))}
          />
        ) : (
          <AppText variant="sm" tone="muted">No center can take a new group now. Open a center to see why, or create a new one.</AppText>
        )}
      </BottomSheet>
    </ScreenLayout>
  );
};

export default HomeScreen;
