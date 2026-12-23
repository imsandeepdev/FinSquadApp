import React, { useState } from 'react';
import { Linking } from 'react-native';
import {
  ActionBar, ActionBarAction, AppText, AppTextInput, Callout, Card, InfoNote, KeyValueList, NextStepCard, ScreenLayout, SegmentedControl,
} from '../../../../components';
import { useDialog } from '../../../../utils/provider/dialogProvider';
import { useToast } from '../../../../utils/provider/toastProvider';
import { fromApiDate, hasCode } from '../../../../reduxSaga/Helper/common/apiHelper';
import { formatMoney } from '../../../../utils/format';
import { VPA_RE, mandatePending } from '../../../../reduxSaga/Helper/payout/payoutHelper';
import { payoutRequests } from '../../../../reduxSaga/Slice/payout/payoutSlice';
import { ApiError } from '../../../../reduxSaga/TypeRequest/common/apiTypes';
import { MandateTypeCode } from '../../../../reduxSaga/TypeRequest/payout';
import { STEP, TOTAL_STAGES, stageProps } from '../../const';
import FileGate from '../../Onboarding/FileGate';
import { useApiError } from '../../Onboarding/useOnboarding';
import { usePapers } from '../../useStageApi';

const TYPES: { label: string; value: MandateTypeCode }[] = [
  { label: 'UPI AutoPay', value: 'UPI_AUTOPAY' },
  { label: 'e-NACH (bank)', value: 'ENACH' },
];

/** Autopay: start it (52), send the link again (53), ask for the news (54). A failed one is started again with `replace`. */
const ApiMandate: React.FC<{ customerId: number }> = ({ customerId }) => {
  const toast = useToast();
  const { confirm } = useDialog();
  const onApiError = useApiError();
  const { dispatch, papers, read, load, call } = usePapers(customerId);
  const [type, setType] = useState<MandateTypeCode>('UPI_AUTOPAY');
  const [vpa, setVpa] = useState('');
  const [vpaError, setVpaError] = useState('');
  if (!papers) return <FileGate title="Autopay" loading={read.loading || !read.error} error={read.error} errorTitle="Could not load Autopay" onRetry={load} />;

  const { mandate } = papers;
  const active = mandate?.status === 'Active';
  const pending = mandatePending(papers);
  const vpaBad = type === 'UPI_AUTOPAY' && !VPA_RE.test(vpa.trim());

  const start = (replace: boolean) =>
    dispatch(
      payoutRequests.startMandate(
        { mandateType: type, ...(type === 'UPI_AUTOPAY' ? { vpa: vpa.trim() } : {}), ...(replace ? { replace: true } : {}) },
        {
          onSuccess: () => toast.show('Link sent to the customer'),
          onError: (e: ApiError) => {
            if (hasCode(e, 'VPA_INVALID', 'VPA_NOT_ALLOWED')) setVpaError(e.message);
            else if (hasCode(e, 'MANDATE_LIVE')) {
              confirm({ title: 'Replace the old Autopay?', message: e.message, confirmLabel: 'Replace' }).then(ok => ok && start(true));
            } else onApiError(e);
          },
        },
      ),
    );

  const actions: ActionBarAction[] = pending
    ? [
        {
          label: 'Resend link',
          loading: call('resendMandate').loading,
          onPress: () => dispatch(payoutRequests.resendMandate(undefined, { onSuccess: () => toast.show('Link sent again'), onError: onApiError })),
        },
        ...(mandate?.authUrl
          ? [{ label: 'Open on this phone', onPress: () => Linking.openURL(mandate.authUrl!).catch(() => toast.show('Could not open the page', { tone: 'danger' })) }]
          : []),
        { label: 'Refresh', icon: 'refresh', loading: call('refreshPapers').loading, onPress: () => dispatch(payoutRequests.refreshPapers(undefined, { onError: onApiError })) },
      ]
    : [
        {
          label: 'Send the link',
          icon: 'send',
          disabled: vpaBad || !papers.bankAccount,
          loading: call('startMandate').loading,
          // One is there already but failed or expired: the server needs to be told to start over.
          onPress: () => start(!!mandate),
        },
      ];

  return (
    <ScreenLayout
      title="Set up Autopay"
      subtitle={`Step ${STEP.predisb} of ${TOTAL_STAGES} · ${papers.customer.name} · ${papers.application.applicationNo}`}
      stage={stageProps(STEP.predisb)}
      onRefresh={load}
      refreshing={read.loading}
      footer={active || papers.payoutStarted ? undefined : <ActionBar actions={actions} hint={pending || papers.bankAccount ? undefined : 'Add her bank account first'} />}>
      {active ? (
        <NextStepCard state="done" title="Autopay is approved" description={mandate.umrn ? `UMRN ${mandate.umrn}` : undefined} />
      ) : pending ? (
        <NextStepCard state="waiting" who="Customer" title="She approves Autopay on her phone" description="The link went by SMS. After she approves, tap Refresh." />
      ) : (
        <NextStepCard
          title={mandate ? 'Autopay did not go through: try again' : 'Send the Autopay link'}
          description={mandate?.failureReason ?? 'Instalments are then taken from her bank account on each due date.'}
        />
      )}

      {active || pending ? null : (
        <>
          <SegmentedControl options={TYPES} value={type} onChange={v => setType(v as MandateTypeCode)} />
          {type === 'UPI_AUTOPAY' ? (
            <AppTextInput
              title="Customer’s UPI ID"
              required
              placeholder="name@bank"
              autoCapitalize="none"
              maxLength={100}
              value={vpa}
              onChangeText={t => {
                setVpa(t);
                setVpaError('');
              }}
              isError={!!vpaError}
              errorMessage={vpaError}
              restInputTextProps={{ autoCorrect: false }}
            />
          ) : (
            <AppText variant="xs" tone="muted">{papers.bankAccount ? `From ${papers.bankAccount.bankName} ••${papers.bankAccount.last4}` : ''}</AppText>
          )}
        </>
      )}

      {mandate && (active || pending) ? (
        <Card>
          <KeyValueList
            items={[
              { label: 'Type', value: TYPES.find(t => t.value === mandate.type)?.label ?? mandate.type },
              { label: 'At most per debit', value: formatMoney(mandate.maxAmount) },
              { label: mandate.vpa ? 'UPI ID' : 'Account', value: mandate.vpa ?? (mandate.bankLast4 ? `••${mandate.bankLast4}` : '–') },
              { label: 'From', value: fromApiDate(mandate.startDate) },
              { label: 'Until', value: fromApiDate(mandate.endDate) },
            ]}
          />
        </Card>
      ) : null}
      {pending ? <InfoNote icon="info">The OTP goes to her mobile, also when the page is opened on this phone.</InfoNote> : null}
      {papers.payoutStarted && !active ? <Callout tone="neutral" icon="lock" description="The payout has started: Autopay cannot change any more." /> : null}
    </ScreenLayout>
  );
};

export default ApiMandate;
