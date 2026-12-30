import React, { useCallback } from 'react';
import { View } from 'react-native';
import { useFocusEffect, useNavigation, useRoute } from '@react-navigation/native';
import {
  ActionBar, AppButton, AppIcon, AppText, Card, IconName, NextStepCard, ProgressAvatar, ScreenLayout, SectionCard, StatusChip, Timeline,
} from '../../../../common/components';
import { TimelineStatus } from '../../../../common/components/Timeline';
import { useTheme } from '../../../../common/utils/provider/themeProvider';
import { MFI_ROUTES } from '../../../../common/utils/const';
import { maskMobile } from '../../../../common/utils/format';
import { creditCheckDone, readOnlyFile, readOnlyText, withCreditTeam } from '../../../../reduxSaga/Helper/onboarding/onboardingHelper';
import { onboardingRequests } from '../../../../reduxSaga/Slice/onboarding/onboardingSlice';
import { DecisionOutcome, StepStatus } from '../../../../reduxSaga/TypeRequest/onboarding';
import { STEP, TABS, goToTab } from '../../const';
import { stepSubtitle } from '../const';
import FileGate from '../FileGate';
import { useApiError, useOnboarding, useOpenNext } from '../useOnboarding';
import JourneyChain from './JourneyChain';
import { styles } from './styles';
import AddressCard from '../AddressCard';

const STEP_STATUS: Record<StepStatus, TimelineStatus> = {
  done: 'done', current: 'current', pending: 'pending', failed: 'failed', blocked: 'locked',
};

const CREDIT_TITLE: Record<DecisionOutcome | 'WAITING', string> = {
  DECLINED: 'The customer declined the loan',
  WAITING: 'With the credit team', SENT_BACK: 'Sent back by credit', SANCTIONED: 'Loan sanctioned', REJECTED: 'Not approved by credit',
};

const at = (iso: string | null) =>
  iso ? new Date(iso).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : undefined;

/**
 * CUSTOMER_ONBOARDING: one customer's whole file (GET /mobile/customers/:id), refreshed on every visit.
 * Opened with route param `customerId` from the list, or for the customer already open.
 */
const CustomerOnboardingScreen = () => {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const { theme: { themeColor: c } } = useTheme();
  const onApiError = useApiError();
  const openNext = useOpenNext();
  const { dispatch, file, customerId, call } = useOnboarding();
  const id: number | null = route.params?.customerId ?? customerId;
  const loading = call('getCustomer');

  const load = useCallback(() => {
    if (id !== null) dispatch(onboardingRequests.getCustomer(id, { onError: onApiError }));
  }, [id, dispatch, onApiError]);
  useFocusEffect(load);

  // Until the requested customer's file is here (the store may still hold the previous one).
  if (!file || (id !== null && file.customer.id !== id)) {
    return <FileGate title="Customer onboarding" loading={loading.loading || id !== null} error={loading.error} onRetry={load} />;
  }

  const { customer, otherKyc, application, group } = file;
  // Another officer's customer (`canEdit` false): the file is shown, with no pen and no next step; a paid-out loan can still be opened.
  const readOnly = readOnlyFile(file);
  const nextAction = readOnly ? null : file.nextAction;
  // No next action: with the credit team, decided, not eligible, or in the cool-off after a rejection.
  const credit = withCreditTeam(file);
  const stopped = file.eligibilityStatus === 'Not Eligible' ? 'Not eligible for a loan' : credit ? CREDIT_TITLE[file.decision?.outcome ?? 'WAITING'] : 'Onboarding finished';
  // A form with only optional fields never comes in `nextAction` (28 Dec 2026): it opens from here, before the credit check.
  // Only the forms switched on on the panel, and not the one that is next anyway. Not while the profile step is still to do:
  // its required forms come by `nextAction`, in the server's order.
  const profileOpen = file.steps.some(st => st.key === 'profile' && (st.status === 'pending' || st.status === 'current'));
  const optionalForms = readOnly || !file.aadhaar || profileOpen || creditCheckDone(file) ? [] : ([
    { key: 'personalForm', screen: 'PERSONAL_DETAILS', title: 'Personal details', route: MFI_ROUTES.PERSONAL_DETAILS },
    { key: 'idsForm', screen: 'OTHER_KYC', title: 'KYC & documents', route: MFI_ROUTES.OTHER_KYC },
  ] as const).filter(f => file.fields?.[f.key] !== 'hidden' && nextAction?.screen !== f.screen);
  const facts: { icon: IconName; text: string }[] = [
    { icon: 'phone', text: maskMobile(customer.mobile) },
    ...(file.fields?.voterId === 'hidden' || file.fields?.idsForm === 'hidden' ? [] : [{ icon: 'idcard' as const, text: otherKyc?.voterId ? `Voter ID XXX${otherKyc.voterId.slice(-4)}` : 'Voter ID next' }]),
    { icon: 'calendar', text: `${customer.dobLabel} · ${customer.age}` },
    { icon: 'mapPin', text: `${customer.pin} · ${customer.village}` },
  ];

  return (
    <ScreenLayout
      title="Customer onboarding"
      subtitle={stepSubtitle(`${customer.name} · ${customer.customerNo}`)}
      headerRight={readOnly ? undefined : [{ icon: 'pen', onPress: () => navigation.navigate(MFI_ROUTES.NEW_CUSTOMER, { edit: true }) }]}
      footer={
        <ActionBar
          next={nextAction && file.doneCount < file.totalSteps ? `Step ${file.doneCount + 1} of ${file.totalSteps}` : undefined}
          hint={readOnly ? readOnlyText(file) : nextAction?.hint}
          actions={[
            readOnly
              ? file.loanAccountId
                ? { label: 'Open the loan', icon: 'arrowRight', onPress: () => navigation.navigate(MFI_ROUTES.LOAN_ACCOUNT, { loanId: file.loanAccountId }) }
                : { label: 'Back to customers', onPress: () => goToTab(navigation, TABS.CUSTOMERS) }
              : nextAction
              ? { label: nextAction.text, icon: 'arrowRight', onPress: () => openNext(file, 'navigate') }
              : credit
              ? { label: 'See the application', icon: 'arrowRight', onPress: () => openNext(file, 'navigate') }
              : { label: 'Back to customers', onPress: () => goToTab(navigation, TABS.CUSTOMERS) },
          ]}
        />
      }>
      <NextStepCard
        state={nextAction ? 'now' : 'done'}
        title={readOnly ? readOnlyText(file) : nextAction?.text ?? stopped}
        description={readOnly ? undefined : nextAction?.hint ?? file.decision?.reason ?? file.creditCheck?.description ?? undefined}
        progress={{ done: file.doneCount, total: file.totalSteps, label: file.progress }}
      />
      <Card>
        <View style={styles.head}>
          <ProgressAvatar name={customer.name} step={1} size={56} />
          <View style={styles.headText}>
            <AppText variant="h" numberOfLines={1}>{customer.name}</AppText>
            <AppText variant="xs" tone="muted" num numberOfLines={1}>
              {`${customer.customerNo} · ${customer.village} · ${at(customer.capturedAt) ?? ''}`}
            </AppText>
          </View>
          <StatusChip label={customer.kycStatus === 'VERIFIED' ? 'KYC verified' : 'KYC'} tone={customer.kycStatus === 'VERIFIED' ? 'success' : 'info'} icon="activity" />
        </View>
        <View style={styles.facts}>
          {facts.map(f => (
            <View key={f.text} style={styles.fact}>
              <AppIcon name={f.icon} size={16} color={c.textMuted} />
              <AppText variant="sm" num numberOfLines={1} style={styles.factText}>{f.text}</AppText>
            </View>
          ))}
        </View>
        <View style={styles.chain}>
          <JourneyChain
            items={[
              { label: 'Customer', id: customer.customerNo, sub: 'KYC', current: !application },
              { label: 'Application', id: application?.applicationNo ?? 'Not yet', sub: application?.status ?? `stage ${STEP.apply}`, current: !!application },
              { label: 'Group', id: group?.code ?? group?.name ?? 'Not yet', sub: group?.status ?? 'GRT' },
              { label: 'Loan', id: 'Not yet', sub: 'disbursal' },
            ]}
          />
        </View>
      </Card>

      <SectionCard title="Onboarding" icon="activity" titleStyle="bold" meta={`${file.doneCount} of ${file.totalSteps} done`}>
        <Timeline
          items={file.steps.map(step => ({
            title: step.title,
            subtitle: at(step.at),
            status: STEP_STATUS[step.status],
            right: step.status === 'current' ? <StatusChip label="Now" tone="info" icon="activity" size="sm" /> : undefined,
          }))}
        />
      </SectionCard>
      {optionalForms.length ? (
        <SectionCard title="More details" icon="pen" meta="Before the credit check">
          <View style={styles.facts}>
            {optionalForms.map(f => (
              <AppButton key={f.key} variant="tonal" size="sm" title={f.title} onPress={() => navigation.navigate(f.route)} />
            ))}
          </View>
        </SectionCard>
      ) : null}
      <AddressCard file={file} />
    </ScreenLayout>
  );
};

export default CustomerOnboardingScreen;
