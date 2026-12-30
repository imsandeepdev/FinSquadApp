import React, { useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';
import {
  ActionBar, AppButton, AppIcon, AppText, Callout, Card, OtpInput, ScreenLayout, SegmentedControl, SkeletonList, SuccessBurst, Toggle,
} from '../../../../common/components';
import { useTheme } from '../../../../common/utils/provider/themeProvider';
import { useToast } from '../../../../common/utils/provider/toastProvider';
import { maskMobile } from '../../../../common/utils/format';
import { speak, stopSpeaking } from '../../../../common/utils/speech';
import { hasCode } from '../../../../reduxSaga/Helper/common/apiHelper';
import { consentsToSend } from '../../../../reduxSaga/Helper/master/masterHelper';
import { isWrongOtp } from '../../../../reduxSaga/Helper/onboarding/onboardingHelper';
import { masterRequests } from '../../../../reduxSaga/Slice/master/masterSlice';
import { onboardingRequests } from '../../../../reduxSaga/Slice/onboarding/onboardingSlice';
import { useAppSelector } from '../../../../reduxSaga/Store';
import { ApiError } from '../../../../reduxSaga/TypeRequest/common/apiTypes';
import { ConsentType } from '../../../../reduxSaga/TypeRequest/master/masterTypes';
import { RESEND_SECONDS, stepSubtitle } from '../const';
import FileGate from '../FileGate';
import { useCelebrate } from '../hooks';
import { useCountdown } from '../useCountdown';
import OnboardingSteps from '../OnboardingSteps';
import { useApiError, useOnboarding, useOpenNext } from '../useOnboarding';
import { LANGUAGES } from './const';
import { styles } from './styles';

type Phase = 'consent' | 'otp';

/** CONSENT: the 4 consent texts (API 6), mobile OTP (7), verify with the consents (8). */
const ConsentScreen = () => {
  const { theme: { themeColor: c } } = useTheme();
  const toast = useToast();
  const onApiError = useApiError();
  const openNext = useOpenNext();
  const { dispatch, file, call } = useOnboarding();
  const texts = useAppSelector(s => s.master.consentTexts);
  const language = useAppSelector(s => s.master.consentLanguage);
  const textsCall = useAppSelector(s => s.master.status.fetchConsentTexts);
  const languages = useAppSelector(s => s.master.lookups?.languages) ?? LANGUAGES;
  const otpSent = useAppSelector(s => s.onboarding.otp);

  const [phase, setPhase] = useState<Phase>('consent');
  const [reading, setReading] = useState(false);
  /** The phone read every text to its end, in the language now shown: what `readAloud` of 8 says. */
  const [wasRead, setWasRead] = useState(false);
  const [open, setOpen] = useState<ConsentType | null>('bureau_pull');
  const [ticked, setTicked] = useState<Partial<Record<ConsentType, boolean>>>({});
  const [otp, setOtp] = useState('');
  const [otpError, setOtpError] = useState<ApiError | null>(null);
  const resend = useCountdown(RESEND_SECONDS);
  const { celebrating, celebrate } = useCelebrate();

  // API 6 each time the screen opens: the versions sent with the OTP must be the current ones.
  useEffect(() => {
    dispatch(masterRequests.fetchConsentTexts());
    // The voice stops with the screen.
    return () => stopSpeaking();
  }, [dispatch]);

  if (!file) return <FileGate title="Consent & OTP" />;

  // Each language has its own texts and versions: what she agreed to in the other one does not count.
  const changeLanguage = (next: string) =>
    dispatch(masterRequests.fetchConsentTexts(next, {
      onSuccess: () => {
        setTicked({});
        stopSpeaking();
        setReading(false);
        setWasRead(false);
      },
      onError: onApiError,
    }));

  const mobile = maskMobile(file.customer.mobile);
  const allTicked = texts.length > 0 && texts.every(t => ticked[t.type]);
  const locked = hasCode(otpError, 'OTP_LOCKED');
  const sending = call('sendOtp').loading;
  const verifying = call('verifyOtp').loading;

  const sendOtp = () => {
    setOtp('');
    setOtpError(null);
    dispatch(onboardingRequests.sendOtp(undefined, {
      onSuccess: r => {
        resend.restart(r.resendAfterSec);
        setPhase('otp');
        toast.show(`OTP sent to ${r.sentTo}`);
      },
      onError: e => {
        // OTP_COOLDOWN: one was sent moments ago; the agent can type it.
        if (hasCode(e, 'OTP_COOLDOWN') && otpSent) setPhase('otp');
        onApiError(e);
      },
    }));
  };

  const verify = () => {
    dispatch(onboardingRequests.verifyOtp(
      { otp, consents: consentsToSend(texts), language, readAloud: wasRead },
      {
        onSuccess: saved => celebrate(() => {
          toast.show('Consent saved');
          openNext(saved);
        }),
        onError: e => {
          if (isWrongOtp(e) || hasCode(e, 'OTP_LOCKED')) {
            setOtpError(e);
            return;
          }
          if (hasCode(e, 'CONSENT_VERSION_STALE', 'CONSENT_REQUIRED')) {
            // The texts were reloaded (saga); the customer hears and ticks them again.
            setTicked({});
            setPhase('consent');
          }
          onApiError(e);
        },
      },
    ));
  };

  const errorText = otpError
    ? otpError.triesLeft !== undefined && !locked
      ? `That OTP is not correct. ${otpError.triesLeft} ${otpError.triesLeft === 1 ? 'try' : 'tries'} left.`
      : otpError.message
    : '';

  return (
    <ScreenLayout
      title="Consent & OTP"
      subtitle={stepSubtitle(file.customer.name)}
      banner={<OnboardingSteps current={1} />}
      footer={
        phase === 'consent' ? (
          <ActionBar
            hint={allTicked ? 'Needs internet' : 'Needs internet · all four must be ticked'}
            actions={[{ label: `Send OTP to ${mobile}`, icon: 'send', disabled: !allTicked, loading: sending, onPress: sendOtp }]}
          />
        ) : (
          <ActionBar
            // What comes after the consent depends on the file: Aadhaar when it is not verified yet (the form typed by hand), the live photo
            // for a customer added by Aadhaar, and the repeat loan when the consent of a repaid customer was only too old.
            next={!file.aadhaar ? 'Aadhaar KYC next' : !file.livePhoto ? 'Live photo next' : 'Repeat loan next'}
            hint={locked ? 'Too many wrong tries · send a new OTP' : 'Needs internet · 6 digits'}
            layout="row"
            actions={[
              { label: 'Change consent', onPress: () => setPhase('consent') },
              { label: 'Verify OTP', disabled: otp.length < 6 || locked || celebrating, loading: verifying, onPress: verify },
            ]}
          />
        )
      }>
      {phase === 'consent' ? (
        <>
          <View style={styles.langRow}>
            <View style={styles.seg}>
              <SegmentedControl options={languages} value={language} onChange={changeLanguage} />
            </View>
            <AppButton
              title={reading ? 'Stop' : 'Read aloud'}
              icon="volume"
              variant="secondary"
              disabled={!texts.length}
              onPress={() => {
                if (reading) return stopSpeaking();
                setReading(true);
                // One line a text: its title, then what she agrees to.
                speak(texts.map(t => `${t.title}. ${t.text}`).join('\n'), language)
                  .then(toTheEnd => {
                    if (!toTheEnd) return;
                    setWasRead(true);
                    toast.show('All four consents were read out', { icon: 'volume' });
                  })
                  .catch((e: Error) => toast.show(e.message, { tone: 'warning', icon: 'volume' }))
                  .finally(() => setReading(false));
              }}
            />
          </View>
          {!texts.length ? (
            textsCall?.error ? (
              <Callout
                tone="danger"
                icon="xCircle"
                title="Could not load the consent text"
                description={textsCall.error.message}
                action={{ label: 'Retry', onPress: () => dispatch(masterRequests.fetchConsentTexts()) }}
              />
            ) : (
              <SkeletonList count={4} avatar={false} />
            )
          ) : (
            texts.map(consent => {
              const expanded = open === consent.type;
              return (
                <Card key={consent.type} padded={false}>
                  <View style={styles.consentRow}>
                    <View style={styles.tick}>
                      <Toggle
                        label={consent.title}
                        description="Customer agrees"
                        tag={consent.version}
                        value={!!ticked[consent.type]}
                        onValueChange={v => setTicked(t => ({ ...t, [consent.type]: v }))}
                      />
                    </View>
                    <Pressable
                      onPress={() => setOpen(expanded ? null : consent.type)}
                      accessibilityRole="button"
                      accessibilityLabel={`${expanded ? 'Hide' : 'Read'} ${consent.title} text`}
                      style={styles.chevron}>
                      <AppIcon name={expanded ? 'chevDown' : 'chevRight'} size={18} color={c.textSubtle} />
                    </Pressable>
                  </View>
                  {expanded ? <AppText variant="xs" style={styles.text}>{consent.text}</AppText> : null}
                </Card>
              );
            })
          )}
          <View style={styles.note}>
            <AppIcon name="shield" size={14} color={c.textMuted} />
            <AppText variant="caption" tone="muted">Text, version and language are stored with the OTP</AppText>
          </View>
        </>
      ) : (
        <>
          <Card>
            <View style={styles.otpHead}>
              <AppText variant="h2">Enter the OTP</AppText>
              <AppText variant="xs" tone="muted">{`Sent to ${otpSent?.sentTo ?? mobile}. Ask ${file.customer.name} to read out the 6 digits.`}</AppText>
            </View>
            <View style={styles.otp}>
              <OtpInput
                value={otp}
                onChange={v => { setOtp(v); if (!locked) setOtpError(null); }}
                state={celebrating ? 'success' : otpError ? 'error' : 'default'}
                autoFocus
              />
            </View>
            {celebrating ? (
              <View style={styles.success}>
                <SuccessBurst size={72} />
                <AppText variant="sm" bold tone="success">OTP verified</AppText>
              </View>
            ) : null}
            {otpError ? (
              <View style={styles.error}>
                <AppIcon name="xCircle" size={16} color={c.tone.danger.fg} />
                <AppText variant="xs" bold tone="danger" style={styles.errorText}>{errorText}</AppText>
              </View>
            ) : null}
            <View style={styles.resend}>
              <AppText variant="xs" tone="muted" num>
                {resend.left > 0 ? `Resend OTP in ${resend.label}` : 'Did not get it?'}
              </AppText>
              <Pressable
                disabled={resend.left > 0 || sending}
                onPress={sendOtp}
                accessibilityRole="button"
                style={resend.left > 0 && styles.resendOff}>
                <AppText variant="sm" bold style={styles.link}>Resend OTP</AppText>
              </Pressable>
            </View>
          </Card>
          <Callout
            tone="neutral"
            icon="shieldCheck"
            title="All four consents ticked"
            description={`${texts.map(x => x.title).join(' · ')}. Text, version and language are stored with the OTP.`}
          />
        </>
      )}
    </ScreenLayout>
  );
};

export default ConsentScreen;
