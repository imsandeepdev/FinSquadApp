import React, { useCallback } from 'react';
import { View } from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { ActionBar, AppButton, AppIcon, AppText, Callout, Card, KeyValueList, NextStepCard, ScreenLayout, StatusChip } from '../../../../common/components';
import { MFI_ROUTES } from '../../../../common/utils/const';
import { formatMoney } from '../../../../common/utils/format';
import { useTheme } from '../../../../common/utils/provider/themeProvider';
import { useToast } from '../../../../common/utils/provider/toastProvider';
import { fromApiDate, hasCode, isSessionError } from '../../../../reduxSaga/Helper/common/apiHelper';
import { nextTarget, targetForScreen } from '../../../../reduxSaga/Helper/onboarding/onboardingHelper';
import { collectRequests } from '../../../../reduxSaga/Slice/collect/collectSlice';
import { onboardingRequests } from '../../../../reduxSaga/Slice/onboarding/onboardingSlice';
import { ApiError } from '../../../../reduxSaga/TypeRequest/common/apiTypes';
import { STEP } from '../../const';
import FileGate from '../../Onboarding/FileGate';
import { useCollectApi } from '../../useStageApi';
import ResultHero from '../ResultHero';
import SkipStrip from './SkipStrip';
import { styles } from './styles';

/** The server's names of the stages a repeat loan keeps. */
const SKIP_STEP: Record<string, number> = { Onboarding: STEP.onboard, Center: STEP.center, Group: STEP.group };

/**
 * Repeat loan (75, 76): may this customer take the next loan, by the server's rules (ticks and crosses), and "Start repeat loan"
 * only when canStart. Starting pulls a new credit report: passed, the income assessment opens (center and group stay); refused, the
 * credit check screen shows why. An old consent is taken again first (6 to 8).
 */
const ApiRepeatLoan: React.FC<{ loanId: number }> = ({ loanId }) => {
  const navigation = useNavigation<any>();
  const toast = useToast();
  const { theme: { themeColor } } = useTheme();
  const { dispatch, collect, call } = useCollectApi();
  const read = call('fetchRepeat');
  const starting = call('startRepeat');
  const offer = collect.repeat?.loanId === loanId ? collect.repeat : null;

  const load = useCallback(() => {
    dispatch(collectRequests.fetchRepeat(loanId));
  }, [dispatch, loanId]);
  useFocusEffect(load);

  const onError = (e: ApiError) => {
    if (!isSessionError(e)) toast.show(e.message, { tone: e.status === 0 ? 'warning' : 'danger' });
  };
  /** The customer's file first: the KYC and consent screens work on it. */
  const openForCustomer = (screen: string) =>
    offer &&
    dispatch(
      onboardingRequests.getCustomer(offer.customer.id, {
        onSuccess: file => {
          const { route, params } = targetForScreen(screen, file);
          navigation.navigate(route, params);
        },
        onError,
      }),
    );
  const start = () =>
    dispatch(
      collectRequests.startRepeat(loanId, {
        onSuccess: file => {
          // Refused by the bureau: application null, the credit check screen shows title and description.
          if (!file.application) return navigation.replace(MFI_ROUTES.CREDIT_CHECK);
          const { route, params } = nextTarget(file);
          navigation.replace(route, params);
        },
        onError: e => (hasCode(e, 'CONSENT_EXPIRED') ? openForCustomer('CONSENT') : onError(e)),
      }),
    );

  if (!offer) {
    return <FileGate title="Repeat loan" loading={read.loading || !read.error} error={read.error} errorTitle="Could not load the repeat loan" onRetry={load} />;
  }

  const p = offer.previous;
  const failed = offer.checks.filter(c => !c.ok);
  const first = offer.customer.name.split(' ')[0];
  return (
    <ScreenLayout
      title="Repeat loan"
      subtitle={[offer.customer.name, offer.group, offer.centerCode ?? offer.center].filter(Boolean).join(' · ')}
      onRefresh={load}
      refreshing={read.loading}
      footer={
        offer.canStart ? (
          <ActionBar
            next={`Household income · cycle ${offer.cycle}`}
            actions={[{ label: 'Start repeat loan', icon: 'repeat', loading: starting.loading, onPress: start }]}
          />
        ) : offer.consentNeeded && offer.eligible && !offer.blocked ? (
          <ActionBar actions={[{ label: 'Take the consent again', icon: 'shieldCheck', onPress: () => openForCustomer('CONSENT') }]} />
        ) : undefined
      }>
      {offer.canStart ? (
        <NextStepCard title={`${first} qualifies for up to ${formatMoney(offer.limit)} · starts at stage ${offer.startsAt}`} description="Onboarding, center and group stay. A new credit report, household income, loan application and KFS are made." />
      ) : offer.blocked ? (
        <NextStepCard state="waiting" title="The repeat loan cannot start now" description={offer.blocked} />
      ) : offer.consentNeeded && offer.eligible ? (
        <NextStepCard title="Take the consent again first" description="The customer's consent is more than 90 days old: OTP and the consents again, then come back here." />
      ) : (
        <NextStepCard state="waiting" title="Not ready for a repeat loan" description={failed.map(c => c.detail ?? c.label).join(' · ') || undefined} />
      )}
      {read.error && !read.loading ? <Callout tone="warning" icon="alert" title="Could not refresh" description={read.error.message} action={{ label: 'Retry', onPress: load }} /> : null}
      <ResultHero icon="repeat" title={`Up to ${formatMoney(offer.limit)}`} subtitle={[`Cycle ${offer.cycle}`, offer.scheme].filter(Boolean).join(' · ')} />
      {offer.limitNote ? <AppText variant="xs" tone="muted" align="center">{offer.limitNote}</AppText> : null}
      <AppText variant="xs" tone="muted" align="center">The household income decides the final amount.</AppText>

      <Card>
        <KeyValueList
          items={[
            { label: `Cycle ${p.cycle}`, value: `${formatMoney(p.amount)} · ${offer.loanNo}` },
            { label: 'Closed on', value: p.closedAt ? `${fromApiDate(p.closedAt)} · ${p.instalments} installments` : '–' },
            { label: 'Most days late', value: `${p.maxDaysLate} ${p.maxDaysLate === 1 ? 'day' : 'days'}` },
            { label: 'Attendance', value: p.attendancePercent === null ? 'Not marked' : `${p.attendancePercent}%` },
          ]}
        />
        <View style={styles.rules}>
          {offer.checks.map(c => (
            <View key={c.key} style={styles.rule}>
              <AppIcon name={c.ok ? 'check' : 'x'} size={18} color={c.ok ? themeColor.tone.success.fg : themeColor.tone.danger.fg} strokeWidth={2.4} />
              <View style={styles.flex}>
                <AppText variant="sm">{c.label}</AppText>
                {c.detail ? <AppText variant="xs" tone={c.ok ? 'muted' : 'danger'}>{c.detail}</AppText> : null}
                {!c.ok && c.screen ? <AppButton size="sm" variant="ghost" title="Complete the KYC" onPress={() => openForCustomer(c.screen!)} /> : null}
              </View>
            </View>
          ))}
        </View>
      </Card>

      <Card style={styles.card}>
        <SkipStrip start={offer.startsAt} skipped={offer.skipped.map(k => SKIP_STEP[k]).filter(Boolean)} />
        <View style={styles.chips}>
          {offer.skipped.map(k => (
            <StatusChip key={k} label={`${k} · stays`} tone="neutral" icon="minus" size="sm" dashed />
          ))}
        </View>
      </Card>
    </ScreenLayout>
  );
};

export default ApiRepeatLoan;
