import React, { useCallback, useEffect } from 'react';
import { View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import {
  ActionBar, AppIcon, AppText, Callout, Card, Gauge, Reveal, ScreenLayout, SectionCard, SkeletonList, StatusChip,
} from '../../../../common/components';
import { useTheme } from '../../../../common/utils/provider/themeProvider';
import { creditCheckDone, creditCheckFailed, targetForError } from '../../../../reduxSaga/Helper/onboarding/onboardingHelper';
import { onboardingRequests } from '../../../../reduxSaga/Slice/onboarding/onboardingSlice';
import { useAppSelector } from '../../../../reduxSaga/Store';
import { formatMoney } from '../../../../common/utils/format';
import { TABS, goToTab } from '../../const';
import { stepSubtitle } from '../const';
import FileGate from '../FileGate';
import OnboardingSteps from '../OnboardingSteps';
import { useOnboarding, useOpenNext } from '../useOnboarding';
import Stats from './Stats';
import { styles } from './styles';

/**
 * CREDIT_CHECK (API 16). Runs on open unless the file already has a result. Not eligible still answers 200:
 * creditCheck.eligible false with a title / description, and no next action. Eligible opens a Draft application.
 * With a result on file it only runs again when the agent asks: the report is older than 30 days, or a new loan after a cancelled one.
 */
const CreditCheckScreen = () => {
  const navigation = useNavigation<any>();
  const { theme: { themeColor: c } } = useTheme();
  const openNext = useOpenNext();
  const { dispatch, file, call } = useOnboarding();
  const check = call('runCreditCheck');
  // A stored `Failed` (bureau down earlier) has no figures: it counts as not run yet.
  const result = creditCheckDone(file) ? file!.creditCheck : null;
  const earlierFailure = file?.creditCheck?.status === 'Failed' ? file.creditCheck.message : undefined;

  // The rule the check passes by, from the server's limits (3): no figure of it is written in the app.
  const limits = useAppSelector(s => s.master.lookups?.limits);
  const rule = limits
    ? `Passes with at most ${limits.maxLenders} lenders including us, ${formatMoney(limits.debtCap)} of microfinance debt${limits.maxDpd === undefined ? '' : ` and nothing more than ${limits.maxDpd} days late`}.`
    : null;
  const run = useCallback(() => dispatch(onboardingRequests.runCreditCheck()), [dispatch]);
  useEffect(() => {
    if (file && !result) run();
    // Once per open: a failed run is retried by the agent, not in a loop.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!file) return <FileGate title="Credit check" />;
  const fix = targetForError(check.error, file);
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
              layout="row"
              actions={
                // STEP_OUT_OF_ORDER names the open step, CONSENT_EXPIRED needs the consent again, REPEAT_LOAN the repaid loan: offer that screen.
                fix
                  ? [{ label: 'Try again', onPress: run }, { label: check.error.code === 'REPEAT_LOAN' ? 'Start a repeat loan' : 'Open that step', icon: 'arrowRight', onPress: () => navigation.navigate(fix.route, fix.params) }]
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
            <Callout tone="info" icon="gauge" title="Checking the credit bureau" description={['By Aadhaar reference and Voter ID. This takes a few seconds.', rule].filter(Boolean).join(' ')} />
            <SkeletonList count={3} avatar={false} />
          </>
        )}
      </ScreenLayout>
    );
  }

  const eligible = !creditCheckFailed(file);
  // The server asks for the check again although there is a result: an old report, or a new loan.
  const again = !!result.expired || file.nextAction?.screen === 'CREDIT_CHECK';
  const tone = eligible ? 'success' : 'danger';
  const hint = (
    <View style={styles.hint}>
      <AppIcon name={eligible ? 'checkCircle' : 'xCircle'} size={14} color={c.tone[tone].fg} />
      {/* One line: the bar stays low. */}
      <AppText variant="xs" tone="muted" numberOfLines={1} style={styles.hintText}>
        <AppText variant="xs" bold num>{customer.customerNo}</AppText>
        {application ? (
          <>
            {` · ${application.status} `}
            <AppText variant="xs" bold num>{application.applicationNo}</AppText>
          </>
        ) : (
          ' · no application'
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
          next={eligible && !again ? file.nextAction?.text : undefined}
          hint={hint}
          // Both buttons on one line with short labels (the NEXT strip names the step): the bar stays low, more of the result is in view.
          layout="row"
          actions={
            eligible && file.nextAction
              ? [
                  { label: 'Customers', icon: 'chevLeft', onPress: () => goToTab(navigation, TABS.CUSTOMERS) },
                  again
                    ? { label: result.expired ? 'Run check again' : 'Start a new loan', icon: 'refresh', loading: check.loading, onPress: run }
                    : { label: 'Continue', icon: 'arrowRight', onPress: () => openNext(file) },
                ]
              : [{ label: 'Back to customers', onPress: () => goToTab(navigation, TABS.CUSTOMERS) }]
          }
        />
      }>
      {check.error && !check.loading ? (
        <Callout tone={check.error.status === 0 || check.error.status >= 500 ? 'warning' : 'danger'} icon="alert" title="Credit check did not run" description={check.error.message} />
      ) : result.expired ? (
        <Callout tone="warning" icon="clock" title="This report is older than 30 days" description="Run the credit check again. The household income may then have to be saved again." />
      ) : null}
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
