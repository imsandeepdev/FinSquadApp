import React, { useCallback } from 'react';
import { View } from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import {
  AppButton,
  ActionBar, ActionBarAction, AppIcon, AppText, Callout, Card, InfoNote, KeyValueList, ListCard, NextStepCard, ScreenLayout, SectionCard, StatusChip,
} from '../../../../common/components';
import { KeyValueItem } from '../../../../common/components/KeyValueList';
import { useTheme } from '../../../../common/utils/provider/themeProvider';
import { MFI_ROUTES } from '../../../../common/utils/const';
import { formatINR } from '../../../../common/utils/format';
import { fromApiDate } from '../../../../reduxSaga/Helper/common/apiHelper';
import { readOnlyFile, readOnlyText, targetForScreen } from '../../../../reduxSaga/Helper/onboarding/onboardingHelper';
import { onboardingRequests } from '../../../../reduxSaga/Slice/onboarding/onboardingSlice';
import { CreditDecision, CustomerFile, DecisionFix } from '../../../../reduxSaga/TypeRequest/onboarding';
import { STEP, TABS, TOTAL_STAGES, goToTab, stageProps } from '../../const';
import FileGate from '../../Onboarding/FileGate';
import { useOnboarding } from '../../Onboarding/useOnboarding';
import Chain, { ChainNode } from './Chain';
import TrailCard from './TrailCard';
import { getStyles } from './styles';

const decidedLine = (d: CreditDecision) => [d.by, fromApiDate(d.at)].filter(Boolean).join(' · ');

const chainOf = ({ customer, application, group, loanAccountId }: CustomerFile): ChainNode[] => [
  { label: 'Customer', id: customer.customerNo, status: 'KYC verified', icon: 'shieldCheck', tone: 'success' },
  { label: 'Application', id: application?.applicationNo ?? 'None', status: application?.status ?? 'No open application', icon: 'send', tone: 'info', current: true },
  { label: 'Group', id: group?.code ?? group?.name ?? 'None', status: group?.status ?? '–', icon: 'users', tone: group?.status === 'Active' ? 'success' : 'warning' },
  loanAccountId ? { label: 'Loan', id: 'Paid out', status: 'running', icon: 'banknote', tone: 'success' } : { label: 'Loan', id: 'Not yet', status: 'disbursal', todo: true },
];

/** Credit approved it: the sanctioned terms, with what was asked for struck through where it differs. */
const sanctionItems = (d: CreditDecision): KeyValueItem[] => {
  const s = d.sanctioned!;
  const lessAmount = d.requestedAmount != null && d.requestedAmount !== s.amount;
  const otherTenure = d.requestedTenureMonths != null && d.requestedTenureMonths !== s.tenureMonths;
  return [
    { label: 'Amount', value: formatINR(s.amount), bold: true, changed: lessAmount, was: lessAmount ? formatINR(d.requestedAmount!) : undefined },
    { label: 'Tenure', value: `${s.tenureMonths} months`, changed: otherTenure, was: otherTenure ? `${d.requestedTenureMonths} months` : undefined },
    { label: 'Interest', value: `${s.interestRate}% p.a.` },
    { label: 'Installment', value: formatINR(s.instalment) },
    { label: 'Valid until', value: fromApiDate(s.validUntil) },
  ];
};

/**
 * Stage 7 · the open customer's application with the credit team, from the customer file: waiting, sent back (reason and what
 * to fix), sanctioned (terms; a revised KFS when they differ), rejected (reason and when to apply again) or cancelled.
 * The decision itself is made on the web panel.
 */
const ApiApplicationStatus = () => {
  const navigation = useNavigation<any>();
  const { theme: { themeColor } } = useTheme();
  const s = getStyles(themeColor);
  const { dispatch, file, customerId, call } = useOnboarding();
  const read = call('getCustomer');

  const load = useCallback(() => {
    if (customerId !== null) dispatch(onboardingRequests.getCustomer(customerId));
  }, [customerId, dispatch]);
  useFocusEffect(load);

  if (!file) return <FileGate title="Application status" />;

  const { customer, application, decision, nextAction } = file;
  /** The screen a fix names; a rejected paper opens the documents step of the loan application. */
  const fixIt = (f: DecisionFix) =>
    f.code === 'DOCUMENT' ? navigation.navigate(MFI_ROUTES.LOAN_APPLICATION, { part: 'documents' }) : go(f.screen);
  const go = (screen: string) => {
    const { route, params } = targetForScreen(screen, file);
    navigation.navigate(route, params);
  };
  const readOnly = readOnlyFile(file);
  const refresh: ActionBarAction = { label: 'Refresh', icon: 'refresh', loading: read.loading, onPress: load };
  const customers: ActionBarAction = { label: 'Back to customers', onPress: () => goToTab(navigation, TABS.CUSTOMERS) };

  let title = 'With the credit team';
  let actions: ActionBarAction[] = [customers, refresh];
  let body: React.ReactNode;

  if (decision?.outcome === 'SENT_BACK') {
    title = 'Sent back to fix';
    // A rejected paper can sit in either list (the same file shows in both, under two types): one row per file.
    const seen = new Set<string>();
    const rejected = [...(file.loanDocuments ?? []), ...file.documents]
      .filter(d => d.status === 'rejected' || d.status === 'expired')
      .filter(d => {
        const id = d.documentId ? `#${d.documentId}` : d.type;
        return seen.has(id) ? false : (seen.add(id), true);
      });
    // First fix ("Replace the paper" when one was rejected, else "Fix the loan"), then "Confirm again".
    const fix: ActionBarAction = rejected.length
      ? { label: 'Replace the paper', icon: 'upload', onPress: () => navigation.navigate(MFI_ROUTES.LOAN_APPLICATION, { part: 'documents' }) }
      : { label: 'Fix the loan', icon: 'pen', onPress: () => navigation.navigate(MFI_ROUTES.LOAN_APPLICATION) };
    actions = nextAction ? [fix, { label: 'Confirm again', icon: 'arrowRight', onPress: () => go(nextAction.screen) }] : [customers, refresh];
    body = (
      <>
        <NextStepCard title="Fix what credit asked, then the customer confirms again" description="Change the income, the loan application or a rejected document. The customer then gives a new OTP and signs again." />
        <Card style={s.sentBack}>
          <View style={s.eyebrow}>
            <AppIcon name="refresh" size={16} color={themeColor.tone.warning.fg} />
            <AppText variant="caps" tone="warning">Sent back by credit · fix and resend</AppText>
          </View>
          <AppText variant="h">{decision.reason ?? 'See the credit team’s note'}</AppText>
          <AppText variant="caption" tone="muted">{decidedLine(decision)}</AppText>
        </Card>
        {decision.fixes?.length ? (
          // Everything credit asked for, each its own line with its state.
          <ListCard
            items={decision.fixes.map(f => ({
              icon: f.done ? ('checkCircle' as const) : f.code === 'DOCUMENT' ? ('alert' as const) : ('pen' as const),
              tone: f.done ? ('success' as const) : f.required ? ('danger' as const) : ('neutral' as const),
              title: f.title,
              subtitle: [f.done ? 'Done' : f.required ? 'To fix' : 'Optional', f.note].filter(Boolean).join(' · '),
              right: f.done || readOnly ? undefined : <AppButton size="sm" variant="tonal" title="Fix" onPress={() => fixIt(f)} />,
              onPress: readOnly ? undefined : () => fixIt(f),
            }))}
          />
        ) : readOnly ? null : (
          <ListCard
            items={[
              { icon: 'trending', title: 'Change the income', subtitle: 'Business, household and other loans', onPress: () => navigation.navigate(MFI_ROUTES.INCOME_ASSESSMENT) },
              { icon: 'file', title: 'Change the loan application', subtitle: 'Scheme, amount, people, loan use and documents', onPress: () => navigation.navigate(MFI_ROUTES.LOAN_APPLICATION) },
              ...rejected.map(d => ({
                icon: 'alert' as const, tone: 'danger' as const, title: d.name, subtitle: d.reason ?? 'Upload a new one',
                onPress: () => navigation.navigate(MFI_ROUTES.LOAN_APPLICATION, { part: 'documents' }),
              })),
            ]}
          />
        )}
      </>
    );
  } else if (decision?.outcome === 'SANCTIONED' && decision.sanctioned) {
    title = 'Loan sanctioned';
    const revised = !!decision.revisedKfsRequired;
    actions = revised
      ? [{ label: nextAction?.text ?? 'Customer accepts the revised KFS', icon: 'pen', onPress: () => go('LOAN_CONFIRMATION') }]
      : nextAction
      ? [refresh, { label: nextAction.text, icon: 'arrowRight', onPress: () => go(nextAction.screen) }]
      : [customers, refresh];
    body = (
      <>
        <NextStepCard
          state={revised || nextAction ? 'now' : 'done'}
          title={revised ? 'Credit approved other terms' : nextAction?.text ?? 'Approved by the credit team'}
          description={revised ? 'Show the customer the new terms. She accepts the revised KFS with a new OTP and signature.' : nextAction?.hint ?? 'Nothing to do now. The payout comes next.'}
        />
        <SectionCard title="Sanctioned terms" icon="stamp" titleStyle="bold" meta={<StatusChip label="Sanctioned" tone="success" icon="check" size="sm" />}>
          <KeyValueList items={sanctionItems(decision)} divided />
        </SectionCard>
        {decision.conditions?.length ? (
          <ListCard items={decision.conditions.map(c => ({ icon: 'clipboard' as const, title: c.text, subtitle: [c.stage, c.status].filter(Boolean).join(' · ') || undefined }))} />
        ) : null}
        {decidedLine(decision) ? <InfoNote>{`Decided by ${decidedLine(decision)}`}</InfoNote> : null}
      </>
    );
  } else if (decision?.outcome === 'REJECTED') {
    title = 'Not approved';
    actions = nextAction ? [{ label: nextAction.text, icon: 'arrowRight', onPress: () => go(nextAction.screen) }] : [customers];
    body = (
      <>
        <Callout tone="danger" icon="xOct" title="The credit team did not approve this loan" description={decision.reason ?? undefined} />
        {decision.newApplicationAfter ? (
          <Callout tone="neutral" icon="calendar" title={`New application from ${fromApiDate(decision.newApplicationAfter)}`} description="She cannot apply again before this day." />
        ) : null}
      </>
    );
  } else if (decision?.outcome === 'DECLINED') {
    title = 'Loan declined';
    // A new loan starts only when the agent taps it.
    actions = nextAction ? [customers, { label: 'Start a new application', icon: 'arrowRight', onPress: () => go(nextAction.screen) }] : [customers];
    body = (
      <Callout
        tone="neutral"
        icon="xCircle"
        title="The customer did not want this loan"
        description={[decision.reason, fromApiDate(decision.at)].filter(Boolean).join(' · ')}
      />
    );
  } else if (application && application.status !== 'Draft') {
    body = (
      <>
        <NextStepCard
          state="waiting"
          who="Credit team"
          title="Credit is reviewing · you will be told here"
          description={`${customer.name}'s application ${application.applicationNo} is ${application.status}. Nothing to do now.`}
        />
        <InfoNote>Credit decides in the admin panel. If they send it back, you fix it here.</InfoNote>
      </>
    );
  } else {
    // A Draft still with the agent, or no open application (the customer declined it): a new loan starts only on the agent's tap.
    title = application ? 'Application open' : 'No open application';
    actions = nextAction ? [{ label: application ? nextAction.text : 'Start a new loan', icon: 'arrowRight', onPress: () => go(nextAction.screen) }] : [customers];
    body = (
      <NextStepCard
        state={nextAction ? 'now' : 'done'}
        title={application ? nextAction?.text ?? 'Application open' : 'The last application was cancelled'}
        description={nextAction?.hint ?? undefined}
      />
    );
  }

  return (
    <ScreenLayout
      title={title}
      subtitle={`Step ${STEP.approval} of ${TOTAL_STAGES} · ${customer.name}${application ? ` · ${application.applicationNo}` : ''}`}
      stage={stageProps(STEP.approval)}
      onRefresh={load}
      refreshing={read.loading}
      footer={
        // Another officer's customer (`canEdit` false): nothing here changes the file; a paid-out loan can still be opened.
        readOnly
          ? <ActionBar hint={readOnlyText(file)} actions={[file.loanAccountId ? { label: 'Open the loan', icon: 'arrowRight', onPress: () => navigation.navigate(MFI_ROUTES.LOAN_ACCOUNT, { loanId: file.loanAccountId }) } : customers]} />
          : <ActionBar layout={actions.length > 1 ? 'row' : undefined} actions={actions} />
      }>
      {read.error && !read.loading ? (
        <Callout tone={read.error.status === 0 ? 'warning' : 'danger'} icon="alert" title="Could not refresh" description={read.error.message} action={{ label: 'Retry', onPress: load }} />
      ) : null}
      {body}
      <TrailCard trail={file.trail} />
      <Chain nodes={chainOf(file)} />
    </ScreenLayout>
  );
};

export default ApiApplicationStatus;
