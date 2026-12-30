import React, { useEffect } from 'react';
import { View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { AnimatedNumber, AppText, Card, Eyebrow, ScreenLayout, StatusChip } from '../../../../common/components';
import { useTheme } from '../../../../common/utils/provider/themeProvider';
import { STAGES, STEP, goToTab } from '../../const';
import { homeRequests } from '../../../../reduxSaga/Slice/home/homeSlice';
import { useAppDispatch, useAppSelector } from '../../../../reduxSaga/Store';
import { Target } from '../Home/const';
import { STAGE_TARGETS, stageCounts } from '../Home/view';
import Funnel from './Funnel';
import GroupSetupGuide from './GroupSetupGuide';
import StageRow from './StageRow';
import { LEGEND, STAGE_BLURBS } from './const';
import { getStyles } from './styles';

/** "How the loan journey works": the 10 stages, who acts at each, and where to start. Reached from Home and More. */
const JourneyGuideScreen = () => {
  const navigation = useNavigation<any>();
  const { theme: { themeColor } } = useTheme();
  const styles = getStyles(themeColor);

  const dispatch = useAppDispatch();
  const home = useAppSelector(s => s.home);
  // The group rules of the officer's branch (3 `limits.group`): no size or minute is written in the app.
  const group = useAppSelector(s => s.master.lookups?.limits.group);
  const loaded = home.loadedAt !== null;
  useEffect(() => {
    if (!loaded) dispatch(homeRequests.fetchHome());
  }, [dispatch, loaded]);
  const counts = stageCounts(home.data);
  const open = STAGES.filter(s => counts[s.step] > 0);
  const total = open.reduce((n, s) => n + counts[s.step], 0);
  const busiest = open.length ? open.reduce((a, b) => (counts[b.step] > counts[a.step] ? b : a)) : null;

  const go = (t: Target) => ('tab' in t ? goToTab(navigation, t.tab, t.params) : navigation.navigate(t.route, t.params));

  return (
    <ScreenLayout title="Loan journey" subtitle={`${STAGES.length} stages · who does what`}>
      <Card variant="ink" padded={16} style={styles.hero}>
        <AppText variant="caps" style={styles.heroEyebrow}>Right now</AppText>
        <AppText variant="h" style={styles.heroTitle}>From first visit to last installment</AppText>
        <View style={styles.total}>
          <AnimatedNumber value={total} variant="display" num style={styles.totalNumber} />
          <AppText variant="sm" style={styles.muted}>open items in {open.length} {open.length === 1 ? 'stage' : 'stages'}</AppText>
        </View>
        <View style={styles.funnel}>
          <Funnel counts={counts} />
        </View>
        {busiest ? (
          <AppText variant="xs" style={styles.muted}>
            Busiest: {busiest.title} · {counts[busiest.step]}
          </AppText>
        ) : null}
      </Card>

      <View style={styles.legend}>
        <Eyebrow>Who does what</Eyebrow>
        <View style={styles.chips}>
          {LEGEND.map(a => (
            <StatusChip key={a.label} icon={a.icon} label={a.label} keepCase />
          ))}
        </View>
      </View>

      <View style={styles.path}>
        <View style={styles.pathHead}>
          <Eyebrow>Stage by stage · tap to open</Eyebrow>
        </View>
        {STAGES.map((s, i) => (
          <StageRow
            key={s.step}
            index={i}
            stage={s}
            blurb={s.step === STEP.group && group ? `${STAGE_BLURBS[s.step]} ${group.sizeMin} to ${group.sizeMax} members${group.cgtMode === 0 ? '' : `, training of ${group.cgtMinutes} minutes a session`}.` : STAGE_BLURBS[s.step]}
            count={counts[s.step]}
            last={i === STAGES.length - 1}
            onPress={() => go(STAGE_TARGETS[i])}
          />
        ))}
      </View>

      <GroupSetupGuide onGo={go} />
    </ScreenLayout>
  );
};

export default JourneyGuideScreen;
