import React from 'react';
import { View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { AnimatedNumber, AppText, Card, Eyebrow, ScreenLayout, StatusChip } from '../../../../components';
import { useTheme } from '../../../../utils/provider/themeProvider';
import { STAGES, goToTab } from '../../const';
import { STAGE_COUNTS, STAGE_TARGETS, Target } from '../Home/const';
import Funnel from './Funnel';
import GroupSetupGuide from './GroupSetupGuide';
import StageRow from './StageRow';
import { BUSIEST, LEGEND, OPEN_STAGES, OPEN_TOTAL, STAGE_BLURBS } from './const';
import { getStyles } from './styles';

/** "How the loan journey works": the 10 stages, who acts at each, and where to start. Reached from Home and More. */
const JourneyGuideScreen = () => {
  const navigation = useNavigation<any>();
  const { theme: { themeColor } } = useTheme();
  const styles = getStyles(themeColor);

  const go = (t: Target) => ('tab' in t ? goToTab(navigation, t.tab) : navigation.navigate(t.route, t.params));

  return (
    <ScreenLayout title="Loan journey" subtitle={`${STAGES.length} stages · who does what`}>
      <Card variant="ink" padded={16} style={styles.hero}>
        <AppText variant="caps" style={styles.heroEyebrow}>Right now</AppText>
        <AppText variant="h" style={styles.heroTitle}>From first visit to last instalment</AppText>
        <View style={styles.total}>
          <AnimatedNumber value={OPEN_TOTAL} variant="display" num style={styles.totalNumber} />
          <AppText variant="sm" style={styles.muted}>open items in {OPEN_STAGES} stages</AppText>
        </View>
        <View style={styles.funnel}>
          <Funnel />
        </View>
        <AppText variant="xs" style={styles.muted}>
          Busiest: {STAGES[BUSIEST.step - 1].title} · {BUSIEST.count}
        </AppText>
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
            blurb={STAGE_BLURBS[s.step]}
            count={STAGE_COUNTS[s.step]}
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
