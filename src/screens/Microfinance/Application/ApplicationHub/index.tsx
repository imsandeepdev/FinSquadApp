import React, { useState } from 'react';
import { View } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import {
  ActionBar, ActionBarAction, AppIcon, AppText, Card, ListRow, NextStepCard, ProgressAvatar, ScreenLayout, StatusChip,
} from '../../../../components';
import { bandOf } from '../../../../components/Gauge';
import { ListRowProps } from '../../../../components/ListRow';
import { useTheme } from '../../../../utils/provider/themeProvider';
import { useToast } from '../../../../utils/provider/toastProvider';
import { MFI_ROUTES } from '../../../../utils/const';
import { STAGES, TOTAL_STAGES, stageProps } from '../../const';
import { PEOPLE } from '../../mock';
import PhaseCard from './PhaseCard';
import StepNode from './StepNode';
import { AFTER_SEND, GROUP_PASSED, HUB, HubProgress, HubRow, NEXT, PHASES } from './const';
import { getStyles } from './styles';

const PROGRESS: HubProgress[] = ['apply', 'later', 'ready'];
/** Steps 1-6 are the field officer's; the credit, operations and finance teams handle 7-10. */
const MY_STEPS = 6;

/**
 * S31 application hub = "mission control" for one application. Route params:
 *  - `progress`: 'apply' (default, mockup 134: fill the loan application), 'later' (143: stages 3-4 done or with the BM,
 *    income assessment is the action) or 'ready' (stages 1-5 done, confirm the loan).
 *  - `grt`: 'passed' after the Branch Manager's GRT passed, so stage 4 shows done.
 * Rows open their screen; a locked row says which stage to finish first. The primary is always the current stage.
 */
const ApplicationHubScreen = () => {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const { theme: { themeColor } } = useTheme();
  const s = getStyles(themeColor);
  const toast = useToast();
  const [afterOpen, setAfterOpen] = useState(false);

  const progress: HubProgress = PROGRESS.includes(route.params?.progress) ? route.params.progress : 'apply';
  const grtPassed = route.params?.grt === 'passed';
  const base = HUB[progress];
  const hub = progress === 'later' && grtPassed ? { ...base, rows: base.rows.map(r => (r.step === 4 ? GROUP_PASSED.row : r.step === 3 ? GROUP_PASSED.center : r)) } : base;
  const person = PEOPLE.sunita;
  const next = NEXT[progress];
  const description = progress === 'later' && grtPassed ? 'The group passed its Group Recognition Test (GRT). Record the household income next.' : next.description;
  const done = hub.rows.filter(r => r.state === 'done').length;

  // `pop` returns to the screen when it is already in the stack instead of piling up a second copy.
  const go = (to: { route: keyof typeof MFI_ROUTES; params?: object }) => navigation.navigate(MFI_ROUTES[to.route], to.params, { pop: true });
  const locked = (reason?: string) =>
    toast.show(reason ? `Locked · ${reason}` : `Locked · finish stage ${hub.step} (${STAGES[hub.step - 1].title}) first`, { tone: 'warning', icon: 'lock' });

  const chipOf = (r: HubRow) =>
    r.state === 'done' ? <StatusChip label="Done" tone="success" icon="check" size="sm" />
    : r.state === 'locked' ? <StatusChip label="Locked" icon="lock" size="sm" />
    : r.chip === 'bm' ? <StatusChip label="Waiting · BM" tone="warning" icon="clock" size="sm" />
    : r.chip === 'action' ? <StatusChip label="Your turn" tone="info" icon="user" size="sm" />
    : undefined;
  const rowOf = (r: HubRow): ListRowProps => ({
    title: r.title,
    subtitle: r.subtitle,
    leading: <StepNode n={r.step} state={r.state} />,
    right: chipOf(r),
    chevron: !chipOf(r),
    onPress: () => (r.state === 'locked' ? locked(r.reason) : go(r)),
  });

  const current = hub.rows.find(r => r.state === 'current') ?? hub.rows[0];
  const actions: ActionBarAction[] = [
    ...(progress === 'later' ? [{ label: 'View group', onPress: () => go(hub.rows.find(r => r.step === 4)!) }] : []),
    { label: next.label, icon: next.icon, onPress: () => go(current) },
  ];

  return (
    <ScreenLayout
      title={`Application · ${person.appId}`}
      subtitle={`Step ${hub.step} of 10 · ${person.name} · Draft`}
      stage={stageProps(hub.step)}
      headerRight={[{ icon: 'more', onPress: () => toast.show('More options coming soon', { tone: 'info' }) }]}
      footer={<ActionBar actions={actions} next={next.next} />}>
      <Card variant="ink" padded={16} style={s.hero}>
        <View style={s.heroTop}>
          <View style={s.avatar}>
            <ProgressAvatar name={person.name} step={hub.step} size={52} />
          </View>
          <View style={s.heroText}>
            <AppText variant="h" tone="inverse" numberOfLines={1}>{person.name}</AppText>
            <AppText variant="xs" style={s.muted} numberOfLines={2}>{hub.summary}</AppText>
            {progress === 'apply' && person.score ? (
              <View style={s.score}>
                <View style={[s.scoreDot, { backgroundColor: themeColor.cibil[bandOf(person.score).key] }]} />
                <AppText variant="xs" bold num tone="inverse">{person.score}</AppText>
              </View>
            ) : null}
          </View>
        </View>
        <AppText variant="sm" tone="inverse">
          {`You are on step ${hub.step} of ${TOTAL_STAGES}. Your part: steps 1–${MY_STEPS}. Credit, operations and finance handle 7–${TOTAL_STAGES}.`}
        </AppText>
        <View style={s.bar}>
          {Array.from({ length: MY_STEPS }).map((_, i) => (
            <View
              key={i}
              style={[s.seg, { backgroundColor: i + 1 < hub.step ? themeColor.white : i + 1 === hub.step ? themeColor.appColor : themeColor.ink2 }]}
            />
          ))}
        </View>
      </Card>

      <NextStepCard
        title={next.title}
        description={description}
        progress={{ done, total: MY_STEPS, label: `${done} of ${MY_STEPS} steps done` }}
      />

      {PHASES.map(p => (
        <PhaseCard key={p.key} letter={p.key} title={p.title} meta={p.meta} anyOrder={p.anyOrder}>
          {hub.rows
            .filter(r => p.steps.includes(r.step))
            .map((r, i) => (
              <ListRow key={r.step} {...rowOf(r)} divider={i > 0} />
            ))}
        </PhaseCard>
      ))}

      <PhaseCard letter="D" title="After you send" meta={`Steps 7–${TOTAL_STAGES} · other teams`}>
        <ListRow
          icon="users"
          title="Credit → Operations → Finance → Repayment"
          subtitle={afterOpen ? 'Tap a step to see when it unlocks' : 'Tap to see who does what'}
          right={<AppIcon name={afterOpen ? 'up' : 'chevDown'} size={18} color={themeColor.textSubtle} />}
          onPress={() => setAfterOpen(o => !o)}
        />
        {afterOpen
          ? AFTER_SEND.map(a => (
              <ListRow
                key={a.step}
                divider
                leading={<StepNode n={a.step} state="locked" />}
                title={STAGES[a.step - 1].title}
                subtitle={`${a.owner} ${a.line}`}
                right={<StatusChip label="Locked" icon="lock" size="sm" />}
                onPress={() => locked()}
              />
            ))
          : null}
      </PhaseCard>
    </ScreenLayout>
  );
};

export default ApplicationHubScreen;
