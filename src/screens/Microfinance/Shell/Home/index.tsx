import React, { useCallback, useEffect, useState } from 'react';
import { View } from 'react-native';
import { useFocusEffect, useNavigation, useRoute } from '@react-navigation/native';
import { Callout, ScreenLayout } from '../../../../components';
import { MFI_ROUTES } from '../../../../utils/const';
import { useToast } from '../../../../utils/provider/toastProvider';
import { isNetworkError } from '../../../../reduxSaga/Helper/common/apiHelper';
import { callState } from '../../../../reduxSaga/Slice/common/apiStatus';
import { homeRequests } from '../../../../reduxSaga/Slice/home/homeSlice';
import { useAppDispatch, useAppSelector } from '../../../../reduxSaga/Store';
import { TABS, goToTab } from '../../const';
import { useOpenCustomer } from '../useOpenCustomer';
import ActivityFeed from './ActivityFeed';
import AttentionCard from './AttentionCard';
import CentersRail from './CentersRail';
import CollectionCard from './CollectionCard';
import FollowUps from './FollowUps';
import Hero from './Hero';
import HeroStats from './HeroStats';
import HomeSkeleton from './HomeSkeleton';
import LifecycleGrid from './LifecycleGrid';
import NextMeetingCard from './NextMeetingCard';
import PortfolioCard from './PortfolioCard';
import QuickActions from './QuickActions';
import ScheduleCard from './ScheduleCard';
import SectionHead from './SectionHead';
import WaitingToSync from './WaitingToSync';
import WeekChart from './WeekChart';
import { Target, WAITING_TOTAL } from './const';
import { styles } from './styles';
import { STAGE_TARGETS, attentionItems, clock, groupsAndMembers, heroStats, meetingText, meetingsToday, nextMeeting, recentCustomers, stageCounts } from './view';

/**
 * Home tab: the field officer's day, from the server (customers, centers 22, collections 59, payouts 58), read each time the tab
 * opens. A part that cannot be read keeps its last numbers, or is left out. A long press on the greeting (or route param `offline`)
 * shows the offline demo with its sync queue.
 */
const HomeScreen = () => {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const toast = useToast();
  const dispatch = useAppDispatch();
  const user = useAppSelector(s => s.auth.user);
  const home = useAppSelector(s => s.home);
  const { open, opening } = useOpenCustomer();
  const read = callState(home.status, 'fetchHome');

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

  const go = (t: Target) => ('tab' in t ? goToTab(navigation, t.tab, t.params) : navigation.navigate(t.route, t.params));
  const openQueue = () => navigation.navigate(MFI_ROUTES.SYNC_QUEUE, { offline: demo });

  const now = new Date();
  const { collections, centers, customers, payouts } = home;
  const known = !!(collections || centers || customers || payouts);
  const stats = heroStats(home, now);
  const alerts = attentionItems(home, now).filter(i => i.count > 0);
  const next = nextMeeting(centers, now);
  const at = next && clock(next.nextMeeting!.time);
  const recent = recentCustomers(home);
  const updated = home.loadedAt ? new Date(home.loadedAt) : null;

  return (
    <ScreenLayout
      inkStatusBar
      onRefresh={load}
      refreshing={read.loading && known}
      header={<Hero user={user} alerts={alerts} offline={offline} waiting={demo ? WAITING_TOTAL : null} onToggleOffline={() => setDemo(d => !d)} onOpenSync={openQueue} />}
      hero={<HeroStats items={stats} onPress={i => go(stats[i].to)} />}>
      {read.loading && !known ? (
        <HomeSkeleton />
      ) : (
        <>
          {read.error && !read.loading ? (
            <Callout
              tone={isNetworkError(read.error) ? 'warning' : 'danger'}
              icon={isNetworkError(read.error) ? 'wifiOff' : 'alert'}
              title={known ? 'Some numbers could not be refreshed' : 'Could not load your day'}
              description={read.error.message}
              action={{ label: 'Retry', onPress: load }}
            />
          ) : null}
          <QuickActions
            items={[
              { label: 'New customer', icon: 'userPlus', primary: true, onPress: () => navigation.navigate(MFI_ROUTES.NEW_CUSTOMER) },
              {
                label: 'Create group',
                icon: 'users',
                tone: 'info',
                // A group is made in a center (28).
                onPress: () => {
                  toast.show('Open the center where the group will meet', { tone: 'info' });
                  goToTab(navigation, TABS.CENTERS);
                },
              },
              { label: 'Collect', icon: 'wallet', tone: 'success', onPress: () => goToTab(navigation, TABS.COLLECT) },
              { label: 'Payouts', icon: 'banknote', tone: 'warning', onPress: () => navigation.navigate(MFI_ROUTES.PAYOUTS) },
              { label: 'Sync', icon: 'sync', tone: 'review', onPress: openQueue, badge: demo ? WAITING_TOTAL : undefined },
            ]}
          />
          {known ? <AttentionCard items={alerts} onSelect={i => go(i.to)} /> : null}
          {demo ? <WaitingToSync onOpenQueue={openQueue} /> : null}
          {collections ? <CollectionCard summary={collections.summary} offline={offline} onPress={() => goToTab(navigation, TABS.COLLECT)} /> : null}
          {/* Money is taken only on the Collect tab: the center meeting, overdue and receipt screens are demos that save nothing. */}
          {next && at ? (
            <NextMeetingCard
              time={at.time}
              meridiem={at.meridiem}
              title={next.name}
              subtitle={`${next.nextMeeting!.isToday ? '' : `${meetingText(next)}\n`}${groupsAndMembers(next)}`}
              action={next.nextMeeting!.isToday ? 'Start' : 'Open'}
              onPress={() => (next.nextMeeting!.isToday ? goToTab(navigation, TABS.COLLECT) : navigation.navigate(MFI_ROUTES.CENTER_DETAIL, { centerId: next.id }))}
            />
          ) : null}
          {centers ? <ScheduleCard meetings={meetingsToday(centers, now)} onSelect={c => navigation.navigate(MFI_ROUTES.CENTER_DETAIL, { centerId: c.id })} /> : null}
          {collections ? (
            <>
              <WeekChart collections={collections} offline={offline} />
              <PortfolioCard
                collections={collections}
                paidOut={payouts?.today}
                updated={updated ? `${String(updated.getHours()).padStart(2, '0')}:${String(updated.getMinutes()).padStart(2, '0')}` : undefined}
                offline={offline}
              />
            </>
          ) : null}
          {centers ? (
            <CentersRail
              centers={centers}
              onOpen={centerId => navigation.navigate(MFI_ROUTES.CENTER_DETAIL, { centerId })}
              onNew={() => navigation.navigate(MFI_ROUTES.CENTER_FORM)}
              onSeeAll={() => goToTab(navigation, TABS.CENTERS)}
            />
          ) : null}
          <View style={styles.section}>
            <SectionHead title="Loan lifecycle" right="10 stages" onRight={() => navigation.navigate(MFI_ROUTES.JOURNEY_GUIDE)} />
            <LifecycleGrid counts={stageCounts(home)} onSelect={step => go(STAGE_TARGETS[step - 1])} />
          </View>
          {recent.length ? (
            <ActivityFeed items={recent} opening={opening} onSelect={open} onSeeAll={() => goToTab(navigation, TABS.CUSTOMERS)} />
          ) : null}
          {collections ? (
            <FollowUps loans={collections.counts.overdue} amount={collections.summary.overdue} onPress={() => goToTab(navigation, TABS.COLLECT, { view: 'overdue' })} />
          ) : null}
        </>
      )}
    </ScreenLayout>
  );
};

export default HomeScreen;
