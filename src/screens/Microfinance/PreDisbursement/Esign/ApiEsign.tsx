import React, { useState } from 'react';
import { View } from 'react-native';
import {
  ActionBar, ActionBarAction, AppButton, AppText, Avatar, Callout, Card, InfoNote, NextStepCard, ScreenLayout, StatusChip,
} from '../../../../components';
import { useToast } from '../../../../utils/provider/toastProvider';
import { fromApiDate } from '../../../../reduxSaga/Helper/common/apiHelper';
import { agreementPending } from '../../../../reduxSaga/Helper/payout/payoutHelper';
import { payoutRequests } from '../../../../reduxSaga/Slice/payout/payoutSlice';
import { responsiveSize as rs } from '../../../../res';
import { STEP, TOTAL_STAGES, stageProps } from '../../const';
import FileGate from '../../Onboarding/FileGate';
import { useApiError } from '../../Onboarding/useOnboarding';
import { useOpenFile } from '../../useOpenFile';
import WebPageSheet from '../../WebPageSheet';
import PapersNext from '../PapersNext';
import { usePapers } from '../../useStageApi';

/** Loan agreement: send it for eSign (50), see who has signed, send the link again (51), ask for the news (54), read the document. */
const ApiEsign: React.FC<{ customerId: number }> = ({ customerId }) => {
  const toast = useToast();
  const onApiError = useApiError();
  const { open, opening } = useOpenFile();
  const { dispatch, papers, read, load, call } = usePapers(customerId);
  /** The signing page open inside the app. */
  const [page, setPage] = useState<{ url: string; title: string } | null>(null);
  if (!papers) return <FileGate title="Loan agreement" loading={read.loading || !read.error} error={read.error} errorTitle="Could not load the agreement" onRetry={load} />;

  const { agreement } = papers;
  const signed = agreement?.status === 'Signed';
  const pending = agreementPending(papers);
  const waiting = agreement?.signers.filter(p => p.status !== 'Signed') ?? [];
  const path = agreement?.signedDocumentPath ?? agreement?.documentPath;

  const send: ActionBarAction = {
    label: 'Send for signature',
    icon: 'send',
    loading: call('sendAgreement').loading,
    onPress: () => dispatch(payoutRequests.sendAgreement(undefined, { onSuccess: () => toast.show('Link sent by SMS'), onError: onApiError })),
  };
  const actions: ActionBarAction[] = pending
    ? [
        {
          // Small, beside Refresh on one line.
          label: 'Resend link',
          icon: 'send',
          loading: call('resendAgreement').loading,
          onPress: () => dispatch(payoutRequests.resendAgreement(undefined, { onSuccess: () => toast.show('Link sent again by SMS'), onError: onApiError })),
        },
        { label: 'Refresh', icon: 'refresh', loading: call('refreshPapers').loading, onPress: () => dispatch(payoutRequests.refreshPapers(undefined, { onError: onApiError })) },
      ]
    : [send];

  return (
    <ScreenLayout
      title="Loan agreement"
      subtitle={`Step ${STEP.predisb} of ${TOTAL_STAGES} · ${papers.customer.name} · ${papers.application.applicationNo}`}
      stage={stageProps(STEP.predisb)}
      onRefresh={load}
      refreshing={read.loading}
      footer={signed || papers.payoutStarted ? <PapersNext papers={papers} customerId={customerId} /> : <ActionBar layout={actions.length === 2 ? 'row' : undefined} actions={actions} />}>
      {signed ? (
        <NextStepCard state="done" title="Everyone has signed the agreement" description={`Signed on ${fromApiDate(agreement.signedAt)}`} />
      ) : pending ? (
        <NextStepCard
          state="waiting"
          who="Customer"
          title={`${waiting.map(p => p.name.split(' ')[0]).join(' and ')} must sign`}
          description="They open the SMS link on their own phone and sign with an Aadhaar OTP. Then tap Refresh."
          progress={{ done: agreement!.signers.length - waiting.length, total: agreement!.signers.length }}
        />
      ) : (
        <NextStepCard
          title={agreement ? `The last link is ${agreement.status.toLowerCase()}: send it again` : 'Send the agreement for signature'}
          description={agreement?.problem ?? `${papers.customer.name}${papers.coApplicant ? ` and ${papers.coApplicant.name}` : ''} get an SMS link, valid for 24 hours.`}
        />
      )}

      {agreement?.signers.map(p => (
        <Card key={`${p.role}-${p.name}`}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: rs(12) }}>
            <Avatar name={p.name} size={40} />
            <View style={{ flex: 1 }}>
              <AppText variant="body" bold>{p.name}</AppText>
              <AppText variant="xs" tone="muted">{[p.role, p.signedAt ? `signed ${fromApiDate(p.signedAt)}` : p.mobileLast4 ? `link to ••${p.mobileLast4}` : null].filter(Boolean).join(' · ')}</AppText>
              {p.failureReason ? <AppText variant="xs" tone="danger">{p.failureReason}</AppText> : null}
            </View>
            <StatusChip size="sm" label={p.status} tone={p.status === 'Signed' ? 'success' : p.status === 'Pending' ? 'warning' : 'danger'} icon={p.status === 'Signed' ? 'check' : 'clock'} />
          </View>
          {pending && p.signUrl ? (
            <AppButton
              size="sm"
              variant="tonal"
              icon="link"
              title="Open on this phone"
              containerStyle={{ marginTop: rs(10) }}
              onPress={() => setPage({ url: p.signUrl!, title: `${p.name} signs` })}
            />
          ) : null}
        </Card>
      ))}
      {pending ? <InfoNote icon="info">No phone of their own? Open the page here: the OTP still goes to their mobile. Never enter an OTP of your own.</InfoNote> : null}
      {papers.payoutStarted && !signed ? <Callout tone="neutral" icon="lock" description="The payout has started: the agreement cannot change any more." /> : null}
      {path ? (
        <AppButton
          variant="secondary"
          icon="file"
          title={signed ? 'Read the signed agreement' : 'Read the agreement'}
          loading={opening === path}
          onPress={() => open(path, `Agreement-${papers.application.applicationNo}`)}
        />
      ) : null}
      {/* Closed: ask the server (54) whether she signed, so the chips are right without a tap on Refresh. */}
      <WebPageSheet
        url={page?.url ?? null}
        title={page?.title ?? ''}
        onClose={() => {
          setPage(null);
          dispatch(payoutRequests.refreshPapers(undefined, { onError: onApiError }));
        }}
      />
    </ScreenLayout>
  );
};

export default ApiEsign;
