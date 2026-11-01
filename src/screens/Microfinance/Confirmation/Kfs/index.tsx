import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { StackActions, useNavigation } from '@react-navigation/native';
import {
  ActionBar, ActionBarAction, AppDropdown, AppIcon, AppText, AppTextInput, Card, Eyebrow, FieldRow, InfoNote,
  NextStepCard, OtpInput, PartStepper, Reveal, ScreenLayout, SectionCard, SignatureSheet, SignatureResult, SuccessBurst, Toggle,
} from '../../../../components';
import { useTheme } from '../../../../utils/provider/themeProvider';
import { useToast } from '../../../../utils/provider/toastProvider';
import { MFI_ROUTES } from '../../../../utils/const';
import { maskMobile } from '../../../../utils/format';
import { useStepBack } from '../../../../utils/hooks/useStepBack';
import { motionEnabled } from '../../../../utils/motion';
import { TABS, TOTAL_STAGES, goToTab, stageProps } from '../../const';
import { PEOPLE } from '../../mock';
import DeclineSheet from '../DeclineSheet';
import { useOtpCheck } from '../useOtpCheck';
import KfsTable from './KfsTable';
import SignatureTile, { Signed } from './SignatureTile';
import { CONSENTS, ConsentKey, GROUP_NAME, LANGUAGES, NOMINEE, OTP_RESEND_SECONDS, PART_LABELS, PHASES, Phase, RELATIONS, hhmm } from './const';
import { getStyles } from './styles';

type Who = 'borrower' | 'coApplicant';

/** Stage 6 · loan confirmation (S89): KFS -> consent -> OTP + signatures, with the sign sheet (S90) and decline sheet (S91). */
const KfsScreen = () => {
  const navigation = useNavigation<any>();
  const { theme: { themeColor } } = useTheme();
  const s = getStyles(themeColor);
  const toast = useToast();
  const { sunita, ramesh } = PEOPLE;

  const [phase, setPhase] = useState<Phase>('kfs');
  const [language, setLanguage] = useState(LANGUAGES[0]);
  const [nominee, setNominee] = useState(NOMINEE);
  const [editingNominee, setEditingNominee] = useState(false);
  // Demo state of mockup 167: the joint-liability consent is the one still unticked.
  const [ticked, setTicked] = useState<Record<ConsentKey, boolean>>({ kfs: true, insurance: true, bureau: true, joint: false });
  const otpCheck = useOtpCheck();
  const { otp } = otpCheck;
  const [resendIn, setResendIn] = useState(OTP_RESEND_SECONDS);
  const [signing, setSigning] = useState<Who | null>(null);
  const [signed, setSigned] = useState<Partial<Record<Who, Signed>>>({});
  const [declining, setDeclining] = useState(false);
  // Confirm & send: spinner on the button, then a short "KFS accepted" moment, then on to the status screen.
  const [sending, setSending] = useState<'idle' | 'sending' | 'accepted'>('idle');

  useEffect(() => {
    if (phase !== 'otp' || resendIn === 0) return;
    const t = setTimeout(() => setResendIn(n => n - 1), 1000);
    return () => clearTimeout(t);
  }, [phase, resendIn]);

  useEffect(() => {
    if (sending === 'idle') return;
    const fast = !motionEnabled();
    const t = setTimeout(
      () => {
        if (sending === 'sending') {
          setSending('accepted');
          return;
        }
        // Replace, not push: a sent KFS is finished, back from the status goes to where the officer came from.
        navigation.dispatch(StackActions.replace(MFI_ROUTES.APPLICATION_STATUS));
      },
      fast ? 0 : sending === 'sending' ? 700 : 1200,
    );
    return () => clearTimeout(t);
  }, [sending, navigation]);

  const allTicked = CONSENTS.every(c => ticked[c.key]);
  const missing = [otp.length < 6 && 'OTP', !signed.borrower && 'borrower signature', !signed.coApplicant && 'co-applicant signature'].filter(Boolean);
  const ready = missing.length === 0 && !otpCheck.locked;
  const index = PHASES.indexOf(phase);
  const firstName = sunita.name.split(' ')[0];
  const stepBack = index > 0 ? () => setPhase(PHASES[index - 1]) : undefined;
  useStepBack(stepBack);

  const onSigned = (r: SignatureResult) => {
    if (signing) setSigned(prev => ({ ...prev, [signing]: { mode: r.mode, time: hhmm() } }));
    setSigning(null);
  };

  const resendOtp = () => {
    otpCheck.reset();
    setResendIn(OTP_RESEND_SECONDS);
    toast.show('OTP resent by SMS', { tone: 'info' });
  };

  const decline: ActionBarAction = { label: 'Decline', variant: 'danger', onPress: () => setDeclining(true) };
  let actions: ActionBarAction[];
  let hint: React.ReactNode;
  let nextStep: string | undefined;
  if (phase === 'kfs') {
    actions = [decline, { label: 'Next: Consents', onPress: () => setPhase('consent') }];
    nextStep = 'Consents · the customer agrees';
  } else if (phase === 'consent') {
    actions = [decline, { label: 'Send OTP', icon: 'send', disabled: !allTicked, onPress: () => { setResendIn(OTP_RESEND_SECONDS); setPhase('otp'); } }];
    hint = allTicked ? (
      `Read each line to ${firstName}`
    ) : (
      <View style={s.hint}>
        <AppIcon name="xCircle" size={16} color={themeColor.tone.danger.fg} />
        <AppText variant="xs" tone="danger" bold>Tick all four</AppText>
        <AppText variant="xs" tone="muted">· read each line to {firstName}</AppText>
      </View>
    );
    nextStep = 'OTP & signatures';
  } else {
    actions = [
      decline,
      { label: 'Confirm & send', disabled: !ready, loading: sending === 'sending', onPress: () => otpCheck.check() && setSending('sending') },
    ];
    hint = otpCheck.message ?? (missing.length ? `Still needed: ${missing.join(' · ')}` : 'Needs internet · accepts the KFS and sends to credit');
    nextStep = 'Application status · sent to credit';
  }

  // The one task of this part, in plain words.
  const ticks = CONSENTS.filter(c => ticked[c.key]).length;
  const signDone = 3 - missing.length;
  const step =
    phase === 'kfs'
      ? { title: `Read these terms to ${firstName} in her language`, description: 'The Key Fact Statement (KFS) lists the loan terms on one page. Read every line aloud.' }
      : phase === 'consent'
      ? {
          title: 'Customer agrees to 4 consents',
          description: `Read each line to ${firstName} and tick it. All four are needed to send the OTP.`,
          progress: { done: ticks, total: CONSENTS.length, label: `${ticks} of ${CONSENTS.length} agreed` },
        }
      : {
          title: 'Customer shares the OTP, both sign',
          description: `${firstName} reads out the 6-digit OTP from her SMS. Then the borrower and the co-applicant sign.`,
          progress: { done: signDone, total: 3, label: `${signDone} of 3 done · OTP, 2 signatures` },
        };

  const tiles = (
    <View style={s.tiles}>
      <SignatureTile who="1 · Borrower" signed={signed.borrower} onPress={() => setSigning('borrower')} />
      <SignatureTile who="2 · Co-applicant" signed={signed.coApplicant} onPress={() => setSigning('coApplicant')} />
    </View>
  );
  const signaturesHead = (note: string) => (
    <View style={s.sectionHead}>
      <Eyebrow>Signatures</Eyebrow>
      <AppText variant="sm" tone="muted">{note}</AppText>
    </View>
  );

  return (
    <ScreenLayout
      key={phase}
      title="Confirm the loan terms"
      subtitle={`Step 6 of ${TOTAL_STAGES} · ${sunita.name} · ${sunita.appId}`}
      stage={stageProps(6)}
      onBack={stepBack}
      footer={
        <>
          <ActionBar actions={actions} hint={hint} next={nextStep} />
          <SignatureSheet
            visible={signing !== null}
            onClose={() => setSigning(null)}
            title={`${signing === 'coApplicant' ? 'Co-applicant' : 'Borrower'} · ${signing === 'coApplicant' ? ramesh.name : sunita.name}`}
            meta="KFS v1"
            onDone={onSigned}
          />
          <DeclineSheet
            visible={declining}
            onClose={() => setDeclining(false)}
            onDecline={() => {
              setDeclining(false);
              toast.show(`Loan declined · ${sunita.name}`, { tone: 'warning' });
              goToTab(navigation, TABS.HOME);
            }}
          />
          {sending === 'accepted' ? (
            <Reveal style={[StyleSheet.absoluteFill, s.accepted]}>
              <SuccessBurst size={72} />
              <AppText variant="h2">KFS accepted</AppText>
              <AppText variant="sm" tone="muted">Sent to credit · {sunita.name}</AppText>
            </Reveal>
          ) : null}
        </>
      }>
      <NextStepCard {...step} />
      <Card>
        <PartStepper parts={PART_LABELS} current={index} onPress={sending === 'idle' ? i => setPhase(PHASES[i]) : undefined} />
      </Card>
      {phase === 'kfs' ? <KfsTable language={language} onLanguage={setLanguage} /> : null}

      {phase === 'consent' ? (
        <>
          <SectionCard
            title="Insurance nominee"
            icon="shield"
            bodyStyle={s.nomineeBody}
            meta={
              <Pressable onPress={() => setEditingNominee(e => !e)} hitSlop={8}>
                <AppText variant="sm" bold style={{ textDecorationLine: 'underline' }}>{editingNominee ? 'Done' : 'Edit'}</AppText>
              </Pressable>
            }>
            <FieldRow>
              <AppTextInput title="Nominee name" value={nominee.name} onChangeText={name => setNominee(n => ({ ...n, name }))} locked={!editingNominee} />
              <AppDropdown title="Relation" value={nominee.relation} options={RELATIONS} onSelect={relation => setNominee(n => ({ ...n, relation }))} disabled={!editingNominee} />
            </FieldRow>
          </SectionCard>
          <Card padded={false}>
            {CONSENTS.map((c, i) => (
              <View key={c.key} style={[s.consentRow, i > 0 && s.consentDivider]}>
                <Toggle
                  label={c.label(language)}
                  tag={ticked[c.key] ? c.tag : undefined}
                  value={ticked[c.key]}
                  onValueChange={v => setTicked(t => ({ ...t, [c.key]: v }))}
                  error={ticked[c.key] ? undefined : c.key === 'joint' ? `Required · ${GROUP_NAME}` : 'Required'}
                />
              </View>
            ))}
          </Card>
          {signaturesHead('after the OTP')}
          {tiles}
        </>
      ) : null}

      {phase === 'otp' ? (
        <>
          <Card variant="well">
            <View style={s.summary}>
              <AppIcon name="checkCircle" size={24} color={themeColor.tone.success.fg} />
              <View style={{ flex: 1 }}>
                <AppText variant="sm" bold>4 consents ticked · KFS v1 in {language}</AppText>
                <AppText variant="xs" tone="muted">{CONSENTS.map(c => c.short).join(' · ')}</AppText>
              </View>
            </View>
          </Card>
          <Card>
            <View style={s.otpHead}>
              <AppText variant="h2">Verify with OTP</AppText>
              <Pressable disabled={resendIn > 0 && !otpCheck.locked} onPress={resendOtp} hitSlop={8} style={{ flexShrink: 1 }}>
                <AppText variant="xs" tone="muted" num align="right">
                  +91 {maskMobile(sunita.mobile)} ·{' '}
                  {resendIn > 0 && !otpCheck.locked ? `resend 0:${String(resendIn).padStart(2, '0')}` : <AppText variant="xs" bold>Resend OTP</AppText>}
                </AppText>
              </Pressable>
            </View>
            <OtpInput value={otp} onChange={otpCheck.onChange} state={otpCheck.failed ? 'error' : sending !== 'idle' ? 'success' : 'default'} autoFocus />
            {otpCheck.message ? <AppText variant="xs" tone="danger" bold style={s.otpError}>{otpCheck.message}</AppText> : null}
          </Card>
          {signaturesHead('both required')}
          {tiles}
          <InfoNote icon="mapPin" center>Evidence: time, GPS, device · binding act is the OTP</InfoNote>
        </>
      ) : null}
    </ScreenLayout>
  );
};

export default KfsScreen;
