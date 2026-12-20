import React, { useEffect, useState } from 'react';
import { View } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { ScreenLayout } from '../../../../components';
import { MFI_ROUTES } from '../../../../utils/const';
import { formatINR } from '../../../../utils/format';
import { useMockLoad } from '../../../../utils/hooks/useMockLoad';
import { useToast } from '../../../../utils/provider/toastProvider';
import { TABS, goToTab } from '../../const';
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
import {
  ATTENTION, AttentionItem, HERO_STATS, NEXT_MEETING, STAGE_COUNTS, STAGE_TARGETS, Target, WAITING_TOTAL,
} from './const';
import { styles } from './styles';

/**
 * Home tab: the field officer's day. Online and offline are the same screen: route param `offline`
 * sets the initial state, and a long-press on the greeting toggles it (demo switch, no real network check).
 */
const HomeScreen = () => {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const toast = useToast();
  const { loading, refreshing, onRefresh } = useMockLoad();

  const offlineParam: boolean | undefined = route.params?.offline;
  const [offline, setOffline] = useState(!!offlineParam);
  useEffect(() => {
    if (offlineParam !== undefined) {
      setOffline(offlineParam);
    }
  }, [offlineParam]);

  const go = (t: Target) => ('tab' in t ? goToTab(navigation, t.tab) : navigation.navigate(t.route, t.params));
  const openQueue = () => navigation.navigate(MFI_ROUTES.SYNC_QUEUE, { offline });
  const soon = (what: string) => toast.show(`${what} opens in a later release`, { tone: 'info' });

  const attention: AttentionItem[] = offline
    ? [
        ...ATTENTION,
        {
          icon: 'upload',
          tone: 'warning',
          title: 'Records to sync',
          sub: 'Saved on this phone, waiting for internet',
          count: WAITING_TOTAL,
          to: { route: MFI_ROUTES.SYNC_QUEUE, params: { offline: true } },
        },
      ]
    : ATTENTION;

  return (
    <ScreenLayout
      inkStatusBar
      onRefresh={onRefresh}
      refreshing={refreshing}
      header={
        <Hero
          offline={offline}
          waiting={WAITING_TOTAL}
          onToggleOffline={() => setOffline(o => !o)}
          onOpenSync={openQueue}
        />
      }
      hero={<HeroStats items={HERO_STATS} onPress={i => go(HERO_STATS[i].to)} />}>
      {loading ? (
        <HomeSkeleton />
      ) : (
        <>
          <QuickActions
            items={[
              { label: 'New customer', icon: 'userPlus', primary: true, onPress: () => navigation.navigate(MFI_ROUTES.NEW_CUSTOMER) },
              { label: 'Create group', icon: 'users', tone: 'info', onPress: () => navigation.navigate(MFI_ROUTES.CREATE_GROUP) },
              { label: 'Collect', icon: 'wallet', tone: 'success', onPress: () => goToTab(navigation, TABS.COLLECT) },
              { label: 'Sync', icon: 'sync', tone: 'review', onPress: openQueue, badge: offline ? WAITING_TOTAL : undefined },
            ]}
          />
          <AttentionCard items={attention} onSelect={i => go(i.to)} />
          {offline ? <WaitingToSync onOpenQueue={openQueue} /> : null}
          <CollectionCard offline={offline} onPress={() => goToTab(navigation, TABS.COLLECT)} />
          <NextMeetingCard
            time={NEXT_MEETING.time}
            meridiem={NEXT_MEETING.meridiem}
            title={NEXT_MEETING.center}
            subtitle={
              offline
                ? 'Works offline · receipts sync later'
                : `${NEXT_MEETING.groups} groups · ${NEXT_MEETING.members} members · ${formatINR(NEXT_MEETING.due)} due`
            }
            onPress={() => navigation.navigate(MFI_ROUTES.CENTER_MEETING)}
          />
          <ScheduleCard
            onSelect={m => (m.open ? navigation.navigate(MFI_ROUTES.CENTER_MEETING) : toast.show('This meeting is already closed', { tone: 'info' }))}
          />
          <WeekChart offline={offline} />
          <PortfolioCard offline={offline} />
          <CentersRail
            onOpen={code => navigation.navigate(MFI_ROUTES.CENTER_DETAIL, { code })}
            onNew={() => navigation.navigate(MFI_ROUTES.CENTER_FORM)}
            onSeeAll={() => goToTab(navigation, TABS.CENTERS)}
          />
          <View style={styles.section}>
            <SectionHead title="Loan lifecycle" right="10 stages" onRight={() => navigation.navigate(MFI_ROUTES.JOURNEY_GUIDE)} />
            <LifecycleGrid counts={STAGE_COUNTS} onSelect={step => go(STAGE_TARGETS[step - 1])} />
          </View>
          <ActivityFeed
            offline={offline}
            onSelect={a => (a.to ? go(a.to) : soon(a.title))}
            onSeeAll={() => soon('The full activity log')}
          />
          <FollowUps onPress={() => soon('Follow-ups')} />
        </>
      )}
    </ScreenLayout>
  );
};

export default HomeScreen;
