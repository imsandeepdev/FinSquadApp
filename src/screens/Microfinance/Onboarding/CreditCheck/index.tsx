import React, { useCallback, useEffect } from 'react';
import { View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import {
  ActionBar, AppIcon, AppText, Callout, Card, Gauge, Reveal, ScreenLayout, SectionCard, SkeletonList, StatusChip,
} from '../../../../components';
import { useTheme } from '../../../../utils/provider/themeProvider';
import { MFI_ROUTES } from '../../../../utils/const';
import { creditCheckDone, creditCheckFailed, routeForError } from '../../../../reduxSaga/Helper/onboardingHelper';
import { onboardingRequests } from '../../../../reduxSaga/Slice/onboardingSlice';
import { STEP, TABS, goToTab } from '../../const';
import { stepSubtitle } from '../const';
import FileGate from '../FileGate';
import OnboardingSteps from '../OnboardingSteps';
import { useOnboarding } from '../useOnboarding';
import Stats from './Stats';
import { styles } from './styles';

/**
 * CREDIT_CHECK (API 16). Runs on open unless the file already has a result. Not eligible still answers 200:
 * creditCheck.eligible false with a title / description, and no next action. Eligible opens a Draft application.
 */
const CreditCheckScreen = () => {
  const navigation = useNavigation<any>();
  const { theme: { themeColor: c } } = useTheme();
  const { dispatch, file, call } = useOnboarding();
  const check = call('runCreditCheck');
  // A stored `Failed` (bureau down earlier) has no figures: it counts as not run yet.
  const result = creditCheckDone(file) ? file!.creditCheck : null;
  const earlierFailure = file?.creditCheck?.status === 'Failed' ? file.creditCheck.message : undefined;

  const run = useCallback(() => dispatch(onboardingRequests.runCreditCheck()), [dispatch]);
  useEffect(() => {
    if (file && !result) run();
    // Once per open: a failed run is retried by the agent, not in a loop.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!file) return <FileGate title="Credit check" />;
  const fixRoute = routeForError(check.error);
  const { customer, application } = file;
  const subtitle = stepSubtitle(`${customer.name} · ${customer.customerNo}`);

  if (!result) {
    return (
      <ScreenLayout
        title="Credit check"
        subtitle={subtitle}
        banner={<OnboardingSteps current={4} />}
        footer={
          check.error ? (
            <ActionBar
              actions={
                // STEP_OUT_OF_ORDER names the open step, CONSENT_EXPIRED needs the consent again: offer that screen.
                fixRoute
                  ? [{ label: 'Try again', onPress: run }, { label: 'Open that step', icon: 'arrowRight', onPress: () => navigation.navigate(fixRoute) }]
                  : [{ label: 'Try again', icon: 'refresh', onPress: run }]
              }
            />
          ) : undefined
        }>
        {check.error ? (
          <Callout
            tone={check.error.code === 'VENDOR_UNAVAILABLE' || check.error.status === 0 ? 'warning' : 'danger'}
            icon="alert"
            title="Credit check did not run"
            description={check.error.message}
          />
        ) : earlierFailure && check.loading ? (
          <Callout tone="warning" icon="refresh" title="Trying the bureau again" description={earlierFailure} />
        ) : (
          <>
            <Callout tone="info" icon="gauge" title="Checking the credit bureau" description="By Aadhaar reference and Voter ID. This takes a few seconds." />
            <SkeletonList count={3} avatar={false} />
          </>
        )}
      </ScreenLayout>
    );
  }

  const eligible = !creditCheckFailed(file);
  const tone = eligible ? 'success' : 'danger';
  const hint = (
    <View style={styles.hint}>
      <AppIcon name={eligible ? 'checkCircle' : 'xCircle'} size={14} color={c.tone[tone].fg} />
      <AppText variant="xs" tone="muted" style={styles.hintText}>
        {'KYC verified · '}
        <AppText variant="xs" bold num>{customer.customerNo}</AppText>
        {application ? (
          <>
            {` · ${application.status} `}
            <AppText variant="xs" bold num>{application.applicationNo}</AppText>
            {' opened'}
          </>
        ) : (
          ' · no application opened'
        )}
      </AppText>
    </View>
  );

  return (
    <ScreenLayout
      title="Credit check"
      subtitle={subtitle}
      banner={<OnboardingSteps current={eligible ? 6 : 4} failed={!eligible} />}
      footer={
        <ActionBar
          next={eligible ? `Step ${STEP.income} of 10 · Income assessment` : undefined}
          hint={hint}
          actions={
            eligible && file.nextAction
              ? [
                  { label: 'Back to customers', onPress: () => goToTab(navigation, TABS.CUSTOMERS) },
                  {
                    label: 'Continue to application',
                    icon: 'arrowRight',
                    // Loan stages (income onwards) run from the application hub, whose primary is the file's nextAction.
                    onPress: () => navigation.navigate(MFI_ROUTES.APPLICATION_HUB),
                  },
                ]
              : [{ label: 'Back to customers', onPress: () => goToTab(navigation, TABS.CUSTOMERS) }]
          }
        />
      }>
      <Card>
        <Gauge score={result.score} />
      </Card>
      <Stats bureau={result} />
      {eligible ? null : (
        <Callout
          tone="danger"
          icon="xOct"
          title={result.title ?? 'Not eligible for a group loan'}
          description={result.description ?? undefined}
        />
      )}
      <SectionCard
        title="Microfinance guardrails"
        icon={eligible ? 'checkCircle' : 'xCircle'}
        titleStyle="bold"
        meta={<StatusChip label={eligible ? 'Eligible' : 'Not eligible'} tone={tone} icon={eligible ? 'checkCircle' : 'xOct'} size="sm" />}>
        <View style={styles.rows}>
          {result.guardrails.map((g, i) => (
            <Reveal key={g.key} index={i + 3}>
              <View style={styles.row}>
                <AppIcon name={g.ok ? 'check' : 'x'} size={18} color={c.tone[g.ok ? 'success' : 'danger'].fg} strokeWidth={2.4} />
                <AppText variant="sm" style={styles.rowText}>
                  {g.text}
                  {g.note ? <AppText variant="sm" tone="muted">{` ${g.note}`}</AppText> : null}
                </AppText>
              </View>
            </Reveal>
          ))}
        </View>
      </SectionCard>
    </ScreenLayout>
  );
};

export default CreditCheckScreen;
