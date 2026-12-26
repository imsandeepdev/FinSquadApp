import React, { useCallback, useState } from 'react';
import { Pressable } from 'react-native';
import { useFocusEffect, useNavigation, useRoute } from '@react-navigation/native';
import {
  ActionBar, ActionBarAction, AppDatePicker, AppText, AppTextInput, Callout, Card, KeyValueList, NextStepCard, OtpInput, ScreenLayout, SegmentedControl,
  StatusChip, Toggle,
} from '../../../../components';
import { useToast } from '../../../../utils/provider/toastProvider';
import { formatINR, maskAadhaar } from '../../../../utils/format';
import { fromApiDate, hasCode, isSessionError } from '../../../../reduxSaga/Helper/common/apiHelper';
import { allLoanConsents } from '../../../../reduxSaga/Helper/loan/loanHelper';
import { isWrongOtp } from '../../../../reduxSaga/Helper/onboarding/onboardingHelper';
import { coApplicantLine } from '../../../../reduxSaga/Helper/payout/payoutHelper';
import { payoutActions, payoutRequests } from '../../../../reduxSaga/Slice/payout/payoutSlice';
import { ApiError } from '../../../../reduxSaga/TypeRequest/common/apiTypes';
import { Language } from '../../../../reduxSaga/TypeRequest/payout';
import { responsiveSize as rs } from '../../../../res';
import { isValidAadhaar } from '../../Onboarding/AadhaarKyc/const';
import FileGate from '../../Onboarding/FileGate';
import { useCountdown } from '../../Onboarding/useCountdown';
import { useApiError } from '../../Onboarding/useOnboarding';
import { usePayoutApi } from '../../useStageApi';

const LANGUAGES: { label: string; value: Language }[] = [{ label: 'English', value: 'en' }, { label: 'हिन्दी', value: 'hi' }];

/**
 * The co-applicant's own check (41 to 46), before the payout: consent with OTP, Aadhaar with OTP, credit report. The server's `next`
 * says which part is open. The Aadhaar number lives only in this screen's state until it is sent.
 */
const CoApplicantScreen = () => {
  const navigation = useNavigation<any>();
  const customerId: number = useRoute<any>().params?.customerId ?? 0;
  const toast = useToast();
  const onApiError = useApiError();
  const { dispatch, payout, call } = usePayoutApi();
  const read = call('fetchCoApplicant');
  const view = payout.customerId === customerId ? payout.coApplicant : null;

  const [language, setLanguage] = useState<Language>('hi');
  const [ticked, setTicked] = useState<Record<string, boolean>>({});
  const [readAloud, setReadAloud] = useState(false);
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [otp, setOtp] = useState('');
  const [otpError, setOtpError] = useState<ApiError | null>(null);
  const [aadhaar, setAadhaar] = useState('');
  const [dob, setDob] = useState<string | null>(null);
  const resend = useCountdown(0);

  const load = useCallback(() => {
    dispatch(payoutRequests.fetchCoApplicant(customerId));
  }, [dispatch, customerId]);
  useFocusEffect(load);

  if (!view) return <FileGate title="Co-applicant" loading={read.loading || !read.error} error={read.error} errorTitle="Could not load the co-applicant" onRetry={load} />;

  const co = view.coApplicant;
  const consents = view.consents[language] ?? [];
  const allTicked = consents.length > 0 && consents.every(c => ticked[c.type]) && (language === 'en' || readAloud);
  const locked = hasCode(otpError, 'OTP_LOCKED');
  const formDob = dob ?? fromApiDate(co.dob);

  const clearOtp = () => {
    setOtp('');
    setOtpError(null);
  };
  const restartConsent = () => {
    setTicked({});
    setReadAloud(false);
    setSentTo(null);
    clearOtp();
  };
  const onOtpError = (e: ApiError) => {
    if (isSessionError(e)) return;
    if (isWrongOtp(e) || hasCode(e, 'OTP_LOCKED')) {
      setOtpError(e);
      return;
    }
    // New wording, a wrong person, or an OTP that is gone: that part starts again (the saga reads 41).
    if (hasCode(e, 'CONSENT_VERSION_STALE')) restartConsent();
    clearOtp();
    onApiError(e);
  };

  const sendOtp = () =>
    dispatch(
      payoutRequests.sendCoApplicantOtp(language, {
        onSuccess: r => {
          clearOtp();
          setSentTo(r.sentTo);
          resend.restart(r.resendAfterSec);
          toast.show(`OTP sent to ${r.sentTo}`, { tone: 'info' });
        },
        onError: onApiError,
      }),
    );
  const verifyOtp = () =>
    dispatch(
      payoutRequests.verifyCoApplicantOtp(
        { otp, language, readAloud, consents: allLoanConsents(consents) },
        {
          onSuccess: () => {
            clearOtp();
            toast.show('Consent saved');
          },
          onError: onOtpError,
        },
      ),
    );
  const sendAadhaar = () =>
    dispatch(
      payoutRequests.sendCoApplicantAadhaar(
        { aadhaarNumber: aadhaar, ...(formDob !== fromApiDate(co.dob) ? { dob: formDob } : {}) },
        {
          onSuccess: r => {
            clearOtp();
            resend.restart(r.resendAfterSec);
            toast.show(`OTP sent to the mobile linked with Aadhaar ${maskAadhaar(r.aadhaarLast4)}`);
          },
          onError: onApiError,
        },
      ),
    );
  const verifyAadhaar = () =>
    dispatch(
      payoutRequests.verifyCoApplicantAadhaar(otp, {
        onSuccess: () => {
          clearOtp();
          setAadhaar('');
          toast.show('Aadhaar verified');
        },
        onError: onOtpError,
      }),
    );

  const changeNumber = () => {
    clearOtp();
    setAadhaar('');
    dispatch(payoutActions.aadhaarOtpSent(null));
  };
  const aadhaarSent = payout.aadhaarOtp;
  let actions: ActionBarAction[];
  let hint: string | undefined;
  if (co.next === 'CONSENT') {
    actions = sentTo
      ? [
          { label: 'Change consent', onPress: restartConsent },
          { label: 'Verify OTP', disabled: otp.length < 6 || locked, loading: call('verifyCoApplicantOtp').loading, onPress: verifyOtp },
        ]
      : [{ label: 'Send OTP', icon: 'send', disabled: !allTicked, loading: call('sendCoApplicantOtp').loading, onPress: sendOtp }];
    hint = sentTo || allTicked ? undefined : language === 'hi' && !readAloud ? 'Read the texts out, then tick them all' : 'Tick every consent';
  } else if (co.next === 'AADHAAR') {
    actions = aadhaarSent
      ? [
          { label: 'Change number', onPress: changeNumber },
          { label: 'Verify OTP', disabled: otp.length < 6 || locked, loading: call('verifyCoApplicantAadhaar').loading, onPress: verifyAadhaar },
        ]
      : [{ label: 'Send OTP', icon: 'send', disabled: !isValidAadhaar(aadhaar), loading: call('sendCoApplicantAadhaar').loading, onPress: sendAadhaar }];
  } else if (co.next === 'CREDIT_CHECK') {
    actions = [
      {
        label: 'Run the credit check',
        icon: 'shieldCheck',
        loading: call('coApplicantCreditCheck').loading,
        onPress: () => dispatch(payoutRequests.coApplicantCreditCheck(undefined, { onSuccess: () => toast.show('Credit report received'), onError: onApiError })),
      },
    ];
  } else {
    actions = [{ label: 'Back to the checklist', onPress: () => navigation.goBack() }];
  }

  const otpCard = (title: string, line: string, again: () => void) => (
    <Card>
      <AppText variant="h2">{title}</AppText>
      <AppText variant="xs" tone="muted" style={{ marginBottom: rs(12) }}>{line}</AppText>
      <OtpInput value={otp} onChange={v => { setOtp(v); if (!locked) setOtpError(null); }} state={otpError ? 'error' : 'default'} autoFocus />
      {otpError ? (
        <AppText variant="xs" tone="danger" bold style={{ marginTop: rs(8) }}>
          {otpError.triesLeft !== undefined && !locked ? `That OTP is not correct. ${otpError.triesLeft} ${otpError.triesLeft === 1 ? 'try' : 'tries'} left.` : otpError.message}
        </AppText>
      ) : null}
      <Pressable disabled={resend.left > 0} onPress={again} accessibilityRole="button" style={{ marginTop: rs(12) }}>
        <AppText variant="sm" bold tone={resend.left > 0 ? 'muted' : 'default'}>{resend.left > 0 ? `Resend OTP in ${resend.label}` : 'Resend OTP'}</AppText>
      </Pressable>
    </Card>
  );

  const parts = [
    { title: 'Consent with OTP', done: co.consent.done },
    { title: 'Aadhaar', done: co.aadhaar.done },
    { title: 'Credit report', done: co.credit.done },
  ];

  return (
    <ScreenLayout title="Co-applicant" subtitle={`${co.name} · ${co.relation}`} onRefresh={load} refreshing={read.loading} footer={<ActionBar layout={actions.length > 1 ? 'row' : undefined} actions={actions} hint={hint} />}>
      <NextStepCard
        state={co.next ? 'now' : co.done ? 'done' : 'waiting'}
        who={!co.next && !co.done ? 'Credit team' : undefined}
        title={
          co.next === 'CONSENT' ? `${co.name} gives the consents`
          : co.next === 'AADHAAR' ? `Verify ${co.name.split(' ')[0]}’s Aadhaar`
          : co.next === 'CREDIT_CHECK' ? 'Get the credit report'
          : co.done ? 'Co-applicant verified' : 'With the credit team'
        }
        description={co.next ? undefined : coApplicantLine(co)}
        progress={{ done: parts.filter(p => p.done).length, total: parts.length, label: parts.map(p => `${p.done ? '✓ ' : ''}${p.title}`).join(' · ') }}
      />

      {co.next === 'CONSENT' && !sentTo ? (
        <>
          <SegmentedControl options={LANGUAGES} value={language} onChange={v => { setLanguage(v as Language); restartConsent(); }} />
          {consents.map(c => (
            <Card key={c.type}>
              <Toggle label={c.title} description={c.text} tag={c.version} value={!!ticked[c.type]} onValueChange={v => setTicked(t => ({ ...t, [c.type]: v }))} />
            </Card>
          ))}
          <Toggle label={`I read the texts out to ${co.name.split(' ')[0]}`} value={readAloud} onValueChange={setReadAloud} error={language === 'hi' && !readAloud ? 'Required' : undefined} />
          <Callout
            tone={co.sharesBorrowerMobile ? 'warning' : 'neutral'}
            icon="phone"
            description={co.sharesBorrowerMobile ? `The OTP goes to the customer’s own mobile (${co.mobile}): the co-applicant has no number of their own.` : `The OTP goes to ${co.mobile}`}
          />
        </>
      ) : null}
      {co.next === 'CONSENT' && sentTo ? otpCard('Enter the OTP', `Sent to ${sentTo}`, sendOtp) : null}

      {co.next === 'AADHAAR' && !aadhaarSent ? (
        <>
          {co.aadhaar.problem ? (
            <Callout tone="danger" icon="alert" title="The Aadhaar did not match" description={[co.aadhaar.problem, co.aadhaar.nameOnAadhaar ? `Name on the card: ${co.aadhaar.nameOnAadhaar}` : null].filter(Boolean).join(' · ')} />
          ) : null}
          <AppTextInput
            title="Aadhaar number"
            required
            placeholder="12 digits"
            keyboardType="number-pad"
            maxLength={12}
            value={aadhaar}
            onChangeText={t => setAadhaar(t.replace(/\D/g, '').slice(0, 12))}
            isError={aadhaar.length === 12 && !isValidAadhaar(aadhaar)}
            errorMessage="This Aadhaar number is not valid. Check the 12 digits."
            helperText="Sent once, never stored"
            restInputTextProps={{ autoComplete: 'off', textContentType: 'none' }}
          />
          <AppDatePicker title="Date of birth on the card" value={formDob} onChange={setDob} />
        </>
      ) : null}
      {co.next === 'AADHAAR' && aadhaarSent ? otpCard('Enter the Aadhaar OTP', `Sent to the mobile linked with ${maskAadhaar(aadhaarSent.aadhaarLast4)}`, aadhaar ? sendAadhaar : changeNumber) : null}

      {co.credit.done ? (
        <Card>
          <KeyValueList
            items={[
              { label: 'Credit score', value: co.credit.score ?? 'No score' },
              { label: 'Other lenders', value: co.credit.lenders ?? '–' },
              { label: 'Outstanding', value: co.credit.outstanding != null ? formatINR(co.credit.outstanding) : '–' },
              { label: 'Report', value: <StatusChip size="sm" label={co.credit.accepted ? 'Accepted' : 'With credit'} tone={co.credit.accepted ? 'success' : 'warning'} icon={co.credit.accepted ? 'check' : 'clock'} /> },
            ]}
          />
        </Card>
      ) : null}
      {co.credit.reasons.length ? <Callout tone="warning" icon="alert" title="Credit must look at this report" description={co.credit.reasons.join(' · ')} /> : null}
    </ScreenLayout>
  );
};

export default CoApplicantScreen;
