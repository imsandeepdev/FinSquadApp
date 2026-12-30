import React, { useState } from 'react';
import {
  ActionBar, ActionBarAction, AppButton, AppText, AppTextInput, Callout, Card, InfoNote, KeyValueList, NextStepCard, ScreenLayout, SegmentedControl,
} from '../../../../common/components';
import { useDialog } from '../../../../common/utils/provider/dialogProvider';
import { useToast } from '../../../../common/utils/provider/toastProvider';
import { fromApiDate, hasCode } from '../../../../reduxSaga/Helper/common/apiHelper';
import { formatMoney } from '../../../../common/utils/format';
import { useAppSelector } from '../../../../reduxSaga/Store';
import { VPA_RE, mandatePending } from '../../../../reduxSaga/Helper/payout/payoutHelper';
import { payoutRequests } from '../../../../reduxSaga/Slice/payout/payoutSlice';
import { ApiError } from '../../../../reduxSaga/TypeRequest/common/apiTypes';
import { MandateTypeCode } from '../../../../reduxSaga/TypeRequest/payout';
import { STEP, TOTAL_STAGES, stageProps } from '../../const';
import FileGate from '../../Onboarding/FileGate';
import { useApiError } from '../../Onboarding/useOnboarding';
import { usePapers } from '../../useStageApi';
import WebPageSheet from '../../WebPageSheet';
import PapersNext from '../PapersNext';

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
  /** The bank's Autopay page open inside the app. */
  const [page, setPage] = useState<string | null>(null);
  const upiMax = useAppSelector(st => st.master.lookups?.limits.upiAutopayMax);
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
          // Small, beside Refresh on one line ("Open on this phone" is in the page, as on the loan agreement).
          label: 'Resend link',
          icon: 'send',
          loading: call('resendMandate').loading,
          onPress: () => dispatch(payoutRequests.resendMandate(undefined, { onSuccess: () => toast.show('Link sent again'), onError: onApiError })),
        },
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
      footer={active || papers.payoutStarted ? <PapersNext papers={papers} customerId={customerId} /> : <ActionBar layout={actions.length === 2 ? 'row' : undefined} actions={actions} hint={pending || papers.bankAccount ? undefined : 'Add her bank account first'} />}>
      {active ? (
        <NextStepCard state="done" title="Autopay is approved" description={mandate.umrn ? `UMRN ${mandate.umrn}` : undefined} />
      ) : pending ? (
        <>
          <NextStepCard state="waiting" who="Customer" title="She approves Autopay on her phone" description="The link went by SMS. After she approves, tap Refresh." />
          {mandate?.authUrl ? (
            <>
              <AppButton variant="tonal" icon="link" title="Open on this phone" onPress={() => setPage(mandate.authUrl!)} />
              <InfoNote>No phone of her own? Open the page here: she approves it herself. Never approve it for her.</InfoNote>
            </>
          ) : null}
        </>
      ) : (
        <NextStepCard
          title={mandate ? 'Autopay did not go through: try again' : 'Send the Autopay link'}
          description={mandate?.failureReason ?? 'Installments are then taken from her bank account on each due date.'}
        />
      )}

      {active || pending ? null : (
        <>
          <SegmentedControl options={TYPES} value={type} onChange={v => setType(v as MandateTypeCode)} />
          {/* The largest UPI AutoPay debit is the server's (3 `limits.upiAutopayMax`). */}
          {upiMax ? <AppText variant="xs" tone="muted" num>{`UPI AutoPay up to ${formatMoney(upiMax)} a debit · e-NACH for any amount`}</AppText> : null}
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
      <WebPageSheet
        url={page}
        title="Set up Autopay"
        onClose={() => {
          setPage(null);
          dispatch(payoutRequests.refreshPapers(undefined, { onError: onApiError }));
        }}
      />
    </ScreenLayout>
  );
};

export default ApiMandate;
