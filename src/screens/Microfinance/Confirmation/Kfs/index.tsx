import React, { useEffect, useRef, useState, useCallback } from 'react';
import { Linking, Pressable, StyleSheet, View } from 'react-native';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import {
  ActionBar, ActionBarAction, AppButton, AppIcon, AppText, AppTextInput, Callout, Card, Eyebrow, InfoNote, KeyValueList, ListRow, NextStepCard, OtpInput, PartStepper, Reveal,
  ScreenLayout, SignatureSheet, SignatureResult, SuccessBurst, Toggle,
} from '../../../../components';
import { useTheme } from '../../../../utils/provider/themeProvider';
import { useToast } from '../../../../utils/provider/toastProvider';
import { MFI_ROUTES } from '../../../../utils/const';
import { formatINR } from '../../../../utils/format';
import { useStepBack } from '../../../../utils/hooks/useStepBack';
import { motionEnabled } from '../../../../utils/motion';
import { hasCode, isSessionError } from '../../../../reduxSaga/Helper/common/apiHelper';
import { WITNESS_LABELS, allLoanConsents, padSignature } from '../../../../reduxSaga/Helper/loan/loanHelper';
import { isWrongOtp, targetForScreen } from '../../../../reduxSaga/Helper/onboarding/onboardingHelper';
import { loanRequests } from '../../../../reduxSaga/Slice/loan/loanSlice';
import { ApiError } from '../../../../reduxSaga/TypeRequest/common/apiTypes';
import { PadSignature } from '../../../../reduxSaga/TypeRequest/loan';
import { TOTAL_STAGES, stageProps, STEP } from '../../const';
import FileGate from '../../Onboarding/FileGate';
import { leaveForm } from '../../Onboarding/hooks';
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
 * "Send OTP" (37) is bound to the KFS hash, so a changed KFS starts over; "Confirm & send" (38) accepts the KFS and submits to
 * credit; decline is 39. `revised`: credit approved other terms, the customer accepts those the same way.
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
  /** LEAD_BLOCKED (37, 38): the co-applicant or nominee cannot be accepted. */
  const [blocked, setBlocked] = useState<string | null>(null);
  const [readAloud, setReadAloud] = useState(false);
  const [fixNote, setFixNote] = useState('');
  const [accepted, setAccepted] = useState(false);
  const resend = useCountdown(loan.confirmationOtp?.resendAfterSec ?? 0);

  // Every time the screen comes into view, not only when it opens: the officer leaves it to fix a blocker (a missing paper, the
  // loan application) and comes back to this same screen. Saving the application drops the stored KFS (new terms), so without a
  // new read the screen stayed on its loading skeleton for ever.
  const hasFile = !!file;
  useFocusEffect(
    useCallback(() => {
      if (hasFile) dispatch(loanRequests.fetchConfirmation());
    }, [dispatch, hasFile]),
  );

  // Accepted: a short moment, then the status screen (replace: back from it goes where the officer came from).
  useEffect(() => {
    if (!accepted) return;
    const t = setTimeout(() => leaveForm(navigation, MFI_ROUTES.APPLICATION_STATUS), motionEnabled() ? 1200 : 0);
    return () => clearTimeout(t);
  }, [accepted, navigation]);

  // Other terms or another language = another KFS: the ticks, the OTP and the signatures were for the old one.
  const sha = view?.kfs?.sha256;
  const lastSha = useRef(sha);
  useEffect(() => {
    if (!sha || sha === lastSha.current) return;
    if (lastSha.current) {
      setTicked({});
      setOtp('');
      setOtpError(null);
      setSigned({});
      setReadAloud(false);
      setPhase('kfs');
    }
    lastSha.current = sha;
  }, [sha]);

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
  const { revised } = view;
  // A sent-back application is a Draft again and a revised KFS is not accepted yet: the old confirmation does not count.
  // While a revision is pending, the accepted KFS counts only if it is the shown one (same hash). Not otherwise:
  // the hash also covers the language, so a KFS accepted in Hindi and reopened in English must still count.
  const acceptedThis = !revised || (!!view.confirmation?.sha256 && view.confirmation.sha256 === view.kfs?.sha256);
  const confirmed = !!view.confirmation && acceptedThis && view.application?.status !== 'Draft';
  const header = {
    title: 'Confirm the loan terms',
    subtitle: `Step ${STEP.confirm} of ${TOTAL_STAGES} · ${view.borrower.name} · ${view.application?.applicationNo ?? ''}`,
    stage: stageProps(STEP.confirm),
  };

  const docLink = view.confirmation?.docLink;

  // Already confirmed, or something earlier is still open: say so, nothing to sign yet.
  if (confirmed || !view.ready) {
    return (
      <ScreenLayout
        {...header}
        footer={<ActionBar actions={[{ label: 'Back to application', onPress: () => navigation.navigate(MFI_ROUTES.APPLICATION_HUB, undefined, { pop: true }) }]} />}>
        {confirmed ? (
          <>
            <Callout tone="success" icon="checkCircle" title="Loan confirmed" description={`The customer accepted the KFS. The application is ${view.application?.status}.`} />
            {docLink ? (
              <AppButton
                variant="secondary"
                icon="link"
                title="Open the KFS page"
                onPress={() => Linking.openURL(docLink.url).catch(() => toast.show('Could not open the page', { tone: 'danger' }))}
              />
            ) : null}
          </>
        ) : (
          <>
            {view.sentBack ? <Callout tone="warning" icon="alert" title="Sent back by credit" description={view.sentBack.reason} /> : null}
            <NextStepCard state="waiting" title="Not ready to confirm yet" description="Finish these first. Each one opens its screen." />
            <Card padded={false}>
              {view.errors.map((b, i) => {
                const { route, params } = targetForScreen(b.screen, file);
                return <ListRow key={`${b.stage}-${i}`} divider={i > 0} icon="lock" title={b.message} chevron onPress={() => navigation.navigate(route, params)} />;
              })}
            </Card>
          </>
        )}
      </ScreenLayout>
    );
  }

  const consents = view.consents;
  const allTicked = consents.every(c => ticked[c.type]);
  const needsCo = !!view.coApplicant;
  const readAloudRequired = language !== 'en' || signed.borrower?.mode === 'thumb' || signed.coApplicant?.mode === 'thumb';
  // Every KFS is read out before the consents; `readAloudRequired` only decides if the OTP step asks again.
  const mustRead = !readAloud;
  const missing = [otp.length < 6 && 'OTP', !signed.borrower && 'borrower signature', needsCo && !signed.coApplicant && 'co-applicant signature', mustRead && 'tick that you read the KFS out'].filter(Boolean);
  const sending = call('confirmLoan').loading;

  const onRefused = (e: ApiError) => {
    if (hasCode(e, 'LEAD_BLOCKED')) setBlocked(e.message);
    // The server found nothing drawn on a pad: that one signs again.
    (['borrower', 'coApplicant'] as Who[]).forEach(who => {
      if (e.fields?.[`signatures.${who}.image`]) setSigned(prev => ({ ...prev, [who]: undefined }));
    });
    onApiError(e);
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
        // The saga reads 36 again after any refusal: a new blocker or new terms show by themselves.
        onError: onRefused,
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
          readAloud,
          ...(view.sentBack && fixNote.trim() ? { fixNote: fixNote.trim() } : {}),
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
            onRefused(e);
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
            // A new loan starts only when the agent taps it on the customer's file.
            leaveForm(navigation, MFI_ROUTES.CUSTOMER_ONBOARDING, { customerId: view.customerId });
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
    actions = [declineAction, { label: 'Next: Consents', disabled: mustRead, onPress: () => setPhase('consent') }];
    hint = mustRead ? 'Read the KFS out to her, then tick it below' : undefined;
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
    hint = otpError ?? (missing.length ? `Still needed: ${missing.join(' · ')}` : revised ? 'Needs internet · accepts the revised KFS' : 'Needs internet · accepts the KFS and sends to credit');
    nextStep = revised ? 'Application status · sanctioned' : 'Application status · sent to credit';
  }

  const ticks = consents.filter(c => ticked[c.type]).length;
  const signTotal = needsCo ? 3 : 2;
  const signDone = [otp.length >= 6, signed.borrower, needsCo && signed.coApplicant].filter(Boolean).length;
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
          {/* One line on all three steps: a small Decline, and the step's own button takes the rest. */}
          <ActionBar layout="row" actions={actions} hint={hint} next={nextStep} />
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
            canChangeTerms={!revised}
            reasons={view.declineReasons}
            name={firstName}
            loading={call('declineLoan').loading}
            onDecline={decline}
          />
          {accepted ? (
            <Reveal style={[StyleSheet.absoluteFill, s.accepted]}>
              <SuccessBurst size={72} />
              <AppText variant="h2">{revised ? 'Revised KFS accepted' : 'KFS accepted'}</AppText>
              <AppText variant="sm" tone="muted">{`${revised ? 'Loan sanctioned' : 'Sent to credit'} · ${view.borrower.name}`}</AppText>
            </Reveal>
          ) : null}
        </>
      }>
      <NextStepCard {...step} />
      <Card>
        <PartStepper parts={PART_LABELS} current={index} onPress={sending || accepted ? undefined : i => setPhase(PHASES[i])} />
      </Card>
      {revised ? (
        <Callout tone="warning" icon="alert" title="Credit approved other terms" description="The customer must accept these again with a new OTP and signature.">
          <KeyValueList
            items={[
              { label: 'Amount', value: formatINR(revised.amount), bold: true, changed: revised.amount !== revised.askedAmount, was: revised.amount !== revised.askedAmount ? formatINR(revised.askedAmount) : undefined },
              { label: 'Tenure', value: `${revised.tenureMonths} months`, changed: revised.tenureMonths !== revised.askedTenureMonths, was: revised.tenureMonths !== revised.askedTenureMonths ? `${revised.askedTenureMonths} months` : undefined },
            ]}
          />
        </Callout>
      ) : null}
      {blocked ? (
        <Callout tone="danger" icon="xOct" title="The co-applicant or nominee cannot be accepted" description={blocked} action={revised ? undefined : { label: 'Open the loan form', onPress: () => navigation.navigate(MFI_ROUTES.LOAN_APPLICATION) }} />
      ) : null}
      {view.sentBack ? (
        <Callout tone="warning" icon="alert" title="Sent back by credit" description={view.sentBack.reason}>
          <AppTextInput
            title="What did you fix?"
            optional
            placeholder="Credit reads this"
            value={fixNote}
            onChangeText={setFixNote}
            maxLength={300}
            multiline
          />
        </Callout>
      ) : null}
      {phase === 'kfs' ? (
        <KfsTable
          view={view}
          language={language}
          onLanguage={l => dispatch(loanRequests.fetchConfirmation(l, { onError: onApiError }))}
          readAloud={readAloud}
          onReadAloud={setReadAloud}
        />
      ) : null}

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
          {readAloudRequired ? (
            <Toggle
              label="I read the KFS out to the customer"
              value={readAloud}
              onValueChange={setReadAloud}
              error={readAloud ? undefined : 'Required'}
            />
          ) : null}
          <InfoNote icon="mapPin" center>Evidence: time, device and signatures · binding act is the OTP</InfoNote>
        </>
      ) : null}
    </ScreenLayout>
  );
};

export default KfsScreen;
