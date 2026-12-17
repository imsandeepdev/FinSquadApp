import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { StackActions, useNavigation } from '@react-navigation/native';
import {
  ActionBar, ActionBarAction, AppIcon, AppText, Callout, Card, Eyebrow, InfoNote, ListRow, NextStepCard, OtpInput, PartStepper, Reveal,
  ScreenLayout, SignatureSheet, SignatureResult, SuccessBurst, Toggle,
} from '../../../../components';
import { useTheme } from '../../../../utils/provider/themeProvider';
import { useToast } from '../../../../utils/provider/toastProvider';
import { MFI_ROUTES } from '../../../../utils/const';
import { useStepBack } from '../../../../utils/hooks/useStepBack';
import { motionEnabled } from '../../../../utils/motion';
import { hasCode, isSessionError } from '../../../../reduxSaga/Helper/apiHelper';
import { WITNESS_LABELS, allLoanConsents, confirmationBlockers, padSignature } from '../../../../reduxSaga/Helper/loanHelper';
import { isWrongOtp, routeForScreen } from '../../../../reduxSaga/Helper/onboardingHelper';
import { loanRequests } from '../../../../reduxSaga/Slice/loanSlice';
import { ApiError } from '../../../../reduxSaga/TypeRequest';
import { ConfirmationBlocker, PadSignature } from '../../../../reduxSaga/TypeRequest/loanTypes';
import { TABS, TOTAL_STAGES, goToTab, stageProps, STEP } from '../../const';
import FileGate from '../../Onboarding/FileGate';
import { useCountdown } from '../../Onboarding/useCountdown';
import { useApiError } from '../../Onboarding/useOnboarding';
import { useLoan } from '../../useStageApi';
import DeclineSheet from '../DeclineSheet';
import KfsTable from './KfsTable';
import SignatureTile, { Signed } from './SignatureTile';
import { PART_LABELS, PHASES, Phase, hhmm } from './const';
import { getStyles } from './styles';

type Who = 'borrower' | 'coApplicant';

/**
 * Stage 6 · loan confirmation: KFS -> consents -> OTP + signatures.
 * GET /confirmation (36) gives the KFS, the consents and what still blocks it (ready false: each blocker opens its screen).
 * "Send OTP" (37) is bound to the KFS hash; "Confirm & send" (38) accepts the KFS and submits to credit; decline is 39.
 */
const KfsScreen = () => {
  const navigation = useNavigation<any>();
  const { theme: { themeColor } } = useTheme();
  const s = getStyles(themeColor);
  const toast = useToast();
  const onApiError = useApiError();
  const { dispatch, file, loan, call } = useLoan();
  const read = call('fetchConfirmation');
  const view = loan.confirmation && loan.confirmation.customerId === file?.customer.id ? loan.confirmation : null;

  const [phase, setPhase] = useState<Phase>('kfs');
  const [ticked, setTicked] = useState<Record<string, boolean>>({});
  const [otp, setOtp] = useState('');
  const [otpError, setOtpError] = useState<string | null>(null);
  const [signing, setSigning] = useState<Who | null>(null);
  const [signed, setSigned] = useState<Partial<Record<Who, Signed & { pad: PadSignature }>>>({});
  const [declining, setDeclining] = useState(false);
  const [blockers, setBlockers] = useState<ConfirmationBlocker[]>([]);
  const [accepted, setAccepted] = useState(false);
  const resend = useCountdown(loan.confirmationOtp?.resendAfterSec ?? 0);

  useEffect(() => {
    if (file) dispatch(loanRequests.fetchConfirmation());
    // Once per open.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Accepted: a short moment, then the status screen (replace: back from it goes where the officer came from).
  useEffect(() => {
    if (!accepted) return;
    const t = setTimeout(() => navigation.dispatch(StackActions.replace(MFI_ROUTES.APPLICATION_STATUS)), motionEnabled() ? 1200 : 0);
    return () => clearTimeout(t);
  }, [accepted, navigation]);

  const index = PHASES.indexOf(phase);
  const stepBack = index > 0 ? () => setPhase(PHASES[index - 1]) : undefined;
  useStepBack(stepBack);

  if (!file) return <FileGate title="Confirm the loan terms" />;
  if (!view) {
    return (
      <FileGate
        title="Confirm the loan terms"
        loading={read.loading || !read.error}
        error={read.error}
        errorTitle="Could not load the KFS"
        onRetry={() => dispatch(loanRequests.fetchConfirmation())}
      />
    );
  }

  const firstName = view.borrower.name.split(' ')[0];
  const language = loan.language;
  const open = blockers.length ? blockers : view.errors;
  const header = {
    title: 'Confirm the loan terms',
    subtitle: `Step ${STEP.confirm} of ${TOTAL_STAGES} · ${view.borrower.name} · ${view.application?.applicationNo ?? ''}`,
    stage: stageProps(STEP.confirm),
  };

  // Already confirmed, or something earlier is still open: say so, nothing to sign yet.
  if (view.confirmation || !view.ready) {
    return (
      <ScreenLayout
        {...header}
        footer={<ActionBar actions={[{ label: 'Back to application', onPress: () => navigation.navigate(MFI_ROUTES.APPLICATION_HUB, undefined, { pop: true }) }]} />}>
        {view.confirmation ? (
          <Callout tone="success" icon="checkCircle" title="Loan confirmed" description="The KFS is accepted and the application is with the credit team." />
        ) : (
          <>
            <NextStepCard state="waiting" title="Not ready to confirm yet" description="Finish these first. Each one opens its screen." />
            <Card padded={false}>
              {open.map((b, i) => (
                <ListRow key={`${b.stage}-${i}`} divider={i > 0} icon="lock" title={b.message} subtitle={b.stage} chevron onPress={() => navigation.navigate(routeForScreen(b.screen))} />
              ))}
            </Card>
          </>
        )}
      </ScreenLayout>
    );
  }

  const consents = view.consents;
  const allTicked = consents.every(c => ticked[c.type]);
  const needsCo = !!view.coApplicant;
  const missing = [otp.length < 6 && 'OTP', !signed.borrower && 'borrower signature', needsCo && !signed.coApplicant && 'co-applicant signature'].filter(Boolean);
  const sending = call('confirmLoan').loading;

  const blocked = (e: ApiError) => {
    const list = confirmationBlockers(e);
    if (list.length) {
      setBlockers(list);
      dispatch(loanRequests.fetchConfirmation());
      return true;
    }
    return false;
  };

  const sendOtp = () =>
    dispatch(
      loanRequests.sendConfirmationOtp(undefined, {
        onSuccess: res => {
          setOtp('');
          setOtpError(null);
          resend.restart(res.resendAfterSec);
          setPhase('otp');
          toast.show(`OTP sent to ${res.sentTo}`, { tone: 'info' });
        },
        onError: e => {
          if (!isSessionError(e) && !blocked(e)) onApiError(e);
        },
      }),
    );

  const onSigned = (r: SignatureResult) => {
    const who = signing;
    setSigning(null);
    if (!who) return;
    const pad = padSignature(r);
    if (!pad) {
      toast.show('Could not read the signature. Sign again.', { tone: 'danger' });
      return;
    }
    setSigned(prev => ({ ...prev, [who]: { mode: r.mode, time: hhmm(), pad } }));
  };

  const confirm = () => {
    setOtpError(null);
    dispatch(
      loanRequests.confirmLoan(
        {
          language,
          otp,
          readAloud: true,
          consents: allLoanConsents(consents),
          signatures: { borrower: signed.borrower!.pad, ...(signed.coApplicant ? { coApplicant: signed.coApplicant.pad } : {}) },
        },
        {
          onSuccess: () => setAccepted(true),
          onError: (e: ApiError) => {
            if (isSessionError(e)) return;
            if (isWrongOtp(e)) {
              setOtpError(e.triesLeft != null ? `${e.message} · ${e.triesLeft} ${e.triesLeft === 1 ? 'try' : 'tries'} left` : e.message);
              return;
            }
            if (hasCode(e, 'CONSENT_VERSION_STALE')) {
              // The saga reads 36 again: the new wording must be ticked again.
              setTicked({});
              setPhase('consent');
              toast.show(e.message, { tone: 'warning' });
              return;
            }
            if (!blocked(e)) onApiError(e);
          },
        },
      ),
    );
  };

  const decline = (reason: Parameters<typeof loanRequests.declineLoan>[0]['reason'], note?: string) =>
    dispatch(
      loanRequests.declineLoan(
        { reason, note },
        {
          onSuccess: () => {
            setDeclining(false);
            toast.show(`Loan declined · ${view.borrower.name}`, { tone: 'warning' });
            goToTab(navigation, TABS.CUSTOMERS);
          },
          onError: onApiError,
        },
      ),
    );

  const declineAction: ActionBarAction = { label: 'Decline', variant: 'danger', onPress: () => setDeclining(true) };
  let actions: ActionBarAction[];
  let hint: React.ReactNode;
  let nextStep: string | undefined;
  if (phase === 'kfs') {
    actions = [declineAction, { label: 'Next: Consents', onPress: () => setPhase('consent') }];
    nextStep = 'Consents · the customer agrees';
  } else if (phase === 'consent') {
    actions = [declineAction, { label: 'Send OTP', icon: 'send', disabled: !allTicked, loading: call('sendConfirmationOtp').loading, onPress: sendOtp }];
    hint = allTicked ? `Read each line to ${firstName}` : (
      <View style={s.hint}>
        <AppIcon name="xCircle" size={16} color={themeColor.tone.danger.fg} />
        <AppText variant="xs" tone="danger" bold>{`Tick all ${consents.length}`}</AppText>
        <AppText variant="xs" tone="muted">· read each line to {firstName}</AppText>
      </View>
    );
    nextStep = 'OTP & signatures';
  } else {
    actions = [declineAction, { label: 'Confirm & send', disabled: missing.length > 0, loading: sending, onPress: confirm }];
    hint = otpError ?? (missing.length ? `Still needed: ${missing.join(' · ')}` : 'Needs internet · accepts the KFS and sends to credit');
    nextStep = 'Application status · sent to credit';
  }

  const ticks = consents.filter(c => ticked[c.type]).length;
  const signTotal = needsCo ? 3 : 2;
  const signDone = signTotal - missing.length;
  const step =
    phase === 'kfs'
      ? { title: `Read these terms to ${firstName} in her language`, description: 'The Key Fact Statement (KFS) lists the loan terms on one page. Read every line aloud.' }
      : phase === 'consent'
        ? {
            title: `Customer agrees to ${consents.length} consents`,
            description: `Read each line to ${firstName} and tick it. All are needed to send the OTP.`,
            progress: { done: ticks, total: consents.length, label: `${ticks} of ${consents.length} agreed` },
          }
        : {
            title: needsCo ? 'Customer shares the OTP, both sign' : 'Customer shares the OTP and signs',
            description: `${firstName} reads out the 6-digit OTP from her SMS, then signs.`,
            progress: { done: signDone, total: signTotal, label: `${signDone} of ${signTotal} done` },
          };

  const tiles = (
    <View style={s.tiles}>
      <SignatureTile who="1 · Borrower" signed={signed.borrower} onPress={() => setSigning('borrower')} />
      {needsCo ? <SignatureTile who="2 · Co-applicant" signed={signed.coApplicant} onPress={() => setSigning('coApplicant')} /> : null}
    </View>
  );

  return (
    <ScreenLayout
      key={phase}
      {...header}
      onBack={stepBack}
      footer={
        <>
          <ActionBar actions={actions} hint={hint} next={nextStep} />
          <SignatureSheet
            visible={signing !== null}
            onClose={() => setSigning(null)}
            title={signing === 'coApplicant' ? `Co-applicant · ${view.coApplicant?.name ?? ''}` : `Borrower · ${view.borrower.name}`}
            meta={view.kfs?.sha256 ? `KFS ${view.kfs.sha256.slice(0, 6)}` : undefined}
            witnessOptions={WITNESS_LABELS}
            onDone={onSigned}
          />
          <DeclineSheet
            visible={declining}
            onClose={() => setDeclining(false)}
            reasons={view.declineReasons}
            name={firstName}
            loading={call('declineLoan').loading}
            onDecline={decline}
          />
          {accepted ? (
            <Reveal style={[StyleSheet.absoluteFill, s.accepted]}>
              <SuccessBurst size={72} />
              <AppText variant="h2">KFS accepted</AppText>
              <AppText variant="sm" tone="muted">Sent to credit · {view.borrower.name}</AppText>
            </Reveal>
          ) : null}
        </>
      }>
      <NextStepCard {...step} />
      <Card>
        <PartStepper parts={PART_LABELS} current={index} onPress={sending || accepted ? undefined : i => setPhase(PHASES[i])} />
      </Card>
      {phase === 'kfs' ? <KfsTable view={view} language={language} onLanguage={l => dispatch(loanRequests.fetchConfirmation(l))} /> : null}

      {phase === 'consent' ? (
        <>
          <Card padded={false}>
            {consents.map((c, i) => (
              <View key={c.type} style={[s.consentRow, i > 0 && s.consentDivider]}>
                <Toggle
                  label={c.title}
                  description={c.text}
                  tag={ticked[c.type] ? c.version : undefined}
                  value={!!ticked[c.type]}
                  onValueChange={v => setTicked(t => ({ ...t, [c.type]: v }))}
                  error={ticked[c.type] ? undefined : 'Required'}
                />
              </View>
            ))}
          </Card>
          <View style={s.sectionHead}>
            <Eyebrow>Signatures</Eyebrow>
            <AppText variant="sm" tone="muted">after the OTP</AppText>
          </View>
          {tiles}
        </>
      ) : null}

      {phase === 'otp' ? (
        <>
          <Card variant="well">
            <View style={s.summary}>
              <AppIcon name="checkCircle" size={24} color={themeColor.tone.success.fg} />
              <View style={{ flex: 1 }}>
                <AppText variant="sm" bold>{`${consents.length} consents ticked · KFS in ${view.languages.find(l => l.value === language)?.label ?? language}`}</AppText>
                <AppText variant="xs" tone="muted">{consents.map(c => c.title).join(' · ')}</AppText>
              </View>
            </View>
          </Card>
          <Card>
            <View style={s.otpHead}>
              <AppText variant="h2">Verify with OTP</AppText>
              <Pressable disabled={resend.left > 0} onPress={sendOtp} hitSlop={8} style={{ flexShrink: 1 }}>
                <AppText variant="xs" tone="muted" num align="right">
                  {`${loan.confirmationOtp?.sentTo ?? view.borrower.mobile} · `}
                  {resend.left > 0 ? `resend ${resend.label}` : <AppText variant="xs" bold>Resend OTP</AppText>}
                </AppText>
              </Pressable>
            </View>
            <OtpInput
              value={otp}
              onChange={v => {
                setOtp(v);
                setOtpError(null);
              }}
              state={otpError ? 'error' : accepted ? 'success' : 'default'}
              autoFocus
            />
            {otpError ? <AppText variant="xs" tone="danger" bold style={s.otpError}>{otpError}</AppText> : null}
          </Card>
          <View style={s.sectionHead}>
            <Eyebrow>Signatures</Eyebrow>
            <AppText variant="sm" tone="muted">{needsCo ? 'both required' : 'required'}</AppText>
          </View>
          {tiles}
          <InfoNote icon="mapPin" center>Evidence: time, device and signatures · binding act is the OTP</InfoNote>
        </>
      ) : null}
    </ScreenLayout>
  );
};

export default KfsScreen;
