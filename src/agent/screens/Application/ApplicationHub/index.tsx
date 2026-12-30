import React, { useCallback, useState } from 'react';
import { View } from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import {
  ActionBar, ActionBarAction, AppIcon, AppText, Callout, Card, ListRow, NextStepCard, ProgressAvatar, ScreenLayout, StatusChip,
} from '../../../../common/components';
import { bandOf } from '../../../../common/components/Gauge';
import { ListRowProps } from '../../../../common/components/ListRow';
import { useTheme } from '../../../../common/utils/provider/themeProvider';
import { useToast } from '../../../../common/utils/provider/toastProvider';
import { MFI_ROUTES } from '../../../../common/utils/const';
import { readOnlyFile, readOnlyText, nextTarget, withCreditTeam } from '../../../../reduxSaga/Helper/onboarding/onboardingHelper';
import { onboardingRequests } from '../../../../reduxSaga/Slice/onboarding/onboardingSlice';
import { STAGES, TABS, TOTAL_STAGES, goToTab, stageProps } from '../../const';
import FileGate from '../../Onboarding/FileGate';
import { useOnboarding } from '../../Onboarding/useOnboarding';
import CustomerLoans from '../CustomerLoans';
import PhaseCard from './PhaseCard';
import StepNode from './StepNode';
import { AFTER_SEND, HubRow, PHASES, hubOf } from './const';
import { getStyles } from './styles';

/** Steps 1-6 are the field officer's; the credit, operations and finance teams handle 7-10. */
const MY_STEPS = 6;

/**
 * Application hub = "mission control" for one application, built from the customer file (GET /customers/:id):
 * one row per stage from file.steps, the primary from file.nextAction. Refreshed every time it comes into view,
 * so a GRT passed on the Branch Manager's panel shows up here.
 */
const ApplicationHubScreen = () => {
  const navigation = useNavigation<any>();
  const { theme: { themeColor } } = useTheme();
  const s = getStyles(themeColor);
  const toast = useToast();
  const { dispatch, file, customerId, call } = useOnboarding();
  const refresh = call('getCustomer');
  const [afterOpen, setAfterOpen] = useState(false);

  useFocusEffect(
    useCallback(() => {
      if (customerId) dispatch(onboardingRequests.getCustomer(customerId));
    }, [customerId, dispatch]),
  );

  if (!file) return <FileGate title="Application" />;
  const hub = hubOf(file);
  const { customer, application } = file;
  const done = hub.rows.filter(r => r.state === 'done').length;
  const step = Math.min(hub.step, TOTAL_STAGES);
  const score = file.creditCheck?.score;

  // `pop` returns to the screen when it is already in the stack instead of piling up a second copy.
  // Another officer's customer (`canEdit` false): the stages are shown, none opens a form.
  const readOnly = readOnlyFile(file);
  const go = (to: { route: string; params?: object }) => (readOnly ? toast.show(readOnlyText(file), { tone: 'warning', icon: 'lock' }) : navigation.navigate(to.route, to.params, { pop: true }));
  const locked = (r: HubRow) => {
    const open = hub.rows.find(x => x.state === 'current');
    toast.show(
      r.reason ? `Locked · ${r.reason}` : open ? `Locked · finish stage ${open.step} (${STAGES[open.step - 1].title}) first` : 'Locked',
      { tone: 'warning', icon: 'lock' },
    );
  };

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
    onPress: () => (r.state === 'locked' ? locked(r) : go(r)),
  });

  // With the credit team or decided: the status screen shows it.
  const credit = withCreditTeam(file);
  const actions: ActionBarAction[] = readOnly
    ? [file.loanAccountId
      ? { label: 'Open the loan', icon: 'arrowRight', onPress: () => navigation.navigate(MFI_ROUTES.LOAN_ACCOUNT, { loanId: file.loanAccountId }) }
      : { label: 'Back to customers', onPress: () => goToTab(navigation, TABS.CUSTOMERS) }]
    : hub.next
    ? [{ label: hub.next.label, icon: hub.next.icon, onPress: () => go(hub.next!) }]
    : credit
    ? [{ label: 'See the decision', icon: 'arrowRight', onPress: () => go(nextTarget(file)) }]
    : [{ label: 'Back to customers', onPress: () => goToTab(navigation, TABS.CUSTOMERS) }];
  const stopped = !hub.next && !credit;

  return (
    <ScreenLayout
      title={`Application · ${application?.applicationNo ?? customer.customerNo}`}
      subtitle={`Step ${step} of ${TOTAL_STAGES} · ${customer.name} · ${application?.status ?? 'Draft'}`}
      stage={stageProps(step)}
      footer={<ActionBar actions={actions} hint={readOnly ? readOnlyText(file) : undefined} next={hub.next && !readOnly ? `Step ${step} of ${TOTAL_STAGES} · ${STAGES[step - 1]?.title}` : undefined} />}>
      <Card variant="ink" padded={16} style={s.hero}>
        <View style={s.heroTop}>
          <View style={s.avatar}>
            <ProgressAvatar name={customer.name} step={step} size={52} />
          </View>
          <View style={s.heroText}>
            <AppText variant="h" tone="inverse" numberOfLines={1}>{customer.name}</AppText>
            <AppText variant="xs" style={s.muted} numberOfLines={2}>{`Microfinance (JLG) · ${customer.customerNo}`}</AppText>
            {score ? (
              <View style={s.score}>
                <View style={[s.scoreDot, { backgroundColor: themeColor.cibil[bandOf(score).key] }]} />
                <AppText variant="xs" bold num tone="inverse">{score}</AppText>
              </View>
            ) : null}
          </View>
        </View>
        <AppText variant="sm" tone="inverse">
          {`You are on step ${step} of ${TOTAL_STAGES}. Your part: steps 1–${MY_STEPS}. Credit, operations and finance handle 7–${TOTAL_STAGES}.`}
        </AppText>
        <View style={s.bar}>
          {Array.from({ length: MY_STEPS }).map((_, i) => (
            <View
              key={i}
              style={[s.seg, { backgroundColor: i + 1 < step ? themeColor.white : i + 1 === step ? themeColor.appColor : themeColor.ink2 }]}
            />
          ))}
        </View>
      </Card>

      {refresh.error && !refresh.loading ? (
        <Callout
          tone={refresh.error.status === 0 ? 'warning' : 'danger'}
          icon="alert"
          title="Could not refresh"
          description={refresh.error.message}
          action={{ label: 'Retry', onPress: () => dispatch(onboardingRequests.getCustomer(customer.id)) }}
        />
      ) : null}

      {hub.next ? (
        <NextStepCard
          title={hub.next.title}
          description={hub.next.description}
          progress={{ done, total: MY_STEPS, label: `${done} of ${MY_STEPS} steps done` }}
        />
      ) : credit ? (
        <NextStepCard
          state={file.decision ? 'done' : 'waiting'}
          who="Credit team"
          title={file.decision ? 'Credit has decided' : 'Sent to credit'}
          description={file.decision?.reason ?? 'The credit team reviews and sanctions the loan.'}
        />
      ) : stopped ? (
        <Callout tone="danger" icon="xOct" title="This application cannot go ahead" description={file.creditCheck?.description ?? 'Open the customer to see why.'} />
      ) : null}

      <CustomerLoans customerId={customer.id} />

      {PHASES.map(p => (
        <PhaseCard key={p.key} letter={p.key} title={p.title} meta={p.meta}>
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
                onPress={() => toast.show(`Locked · ${a.owner} ${a.line}`, { tone: 'warning', icon: 'lock' })}
              />
            ))
          : null}
      </PhaseCard>
    </ScreenLayout>
  );
};

export default ApplicationHubScreen;
