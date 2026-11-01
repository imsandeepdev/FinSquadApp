import React, { useState } from 'react';
import { Pressable, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import {
  ActionBar, AppButton, AppIcon, AppText, Callout, Card, OtpInput, ScreenLayout, SegmentedControl, SuccessBurst, Toggle,
} from '../../../../components';
import { useTheme } from '../../../../utils/provider/themeProvider';
import { useToast } from '../../../../utils/provider/toastProvider';
import { MFI_ROUTES } from '../../../../utils/const';
import { maskMobile } from '../../../../utils/format';
import { CUSTOMER, DEMO_OTP, OTP_ATTEMPTS, RESEND_SECONDS, stepSubtitle } from '../const';
import { useCelebrate } from '../hooks';
import { useCountdown } from '../useCountdown';
import OnboardingSteps from '../OnboardingSteps';
import { CONSENTS, ConsentId, LANGUAGES } from './const';
import { styles } from './styles';

type Phase = 'consent' | 'otp';

const ConsentScreen = () => {
  const navigation = useNavigation<any>();
  const { theme: { themeColor: c } } = useTheme();
  const toast = useToast();
  const mobile = maskMobile(CUSTOMER.mobile);

  const [phase, setPhase] = useState<Phase>('consent');
  const [language, setLanguage] = useState('en');
  const [reading, setReading] = useState(false);
  const [open, setOpen] = useState<ConsentId | null>('bureau');
  const [ticked, setTicked] = useState<Record<ConsentId, boolean>>({ bureau: false, aadhaar: false, terms: false, privacy: false });
  const [otp, setOtp] = useState('');
  const [attemptsLeft, setAttemptsLeft] = useState(OTP_ATTEMPTS);
  const [wrong, setWrong] = useState(false);
  const resend = useCountdown(RESEND_SECONDS);
  const { celebrating, celebrate } = useCelebrate();

  const allTicked = CONSENTS.every(x => ticked[x.id]);
  const locked = attemptsLeft === 0;

  const sendOtp = () => {
    setOtp('');
    setWrong(false);
    setAttemptsLeft(OTP_ATTEMPTS);
    resend.restart();
    setPhase('otp');
    toast.show(`OTP sent to ${mobile}`);
  };

  const verify = () => {
    if (otp === DEMO_OTP) {
      celebrate(() => {
        toast.show('Consent saved');
        navigation.popTo(MFI_ROUTES.CUSTOMER_ONBOARDING, undefined, { merge: true });
      });
      return;
    }
    setWrong(true);
    setAttemptsLeft(n => n - 1);
  };

  const errorText = locked
    ? 'Too many wrong tries. Send a new OTP.'
    : `That OTP is not correct. ${attemptsLeft} ${attemptsLeft === 1 ? 'try' : 'tries'} left.`;

  return (
    <ScreenLayout
      title="Consent & OTP"
      subtitle={stepSubtitle(CUSTOMER.name)}
      banner={<OnboardingSteps current={1} />}
      footer={
        phase === 'consent' ? (
          <ActionBar
            hint={allTicked ? 'Needs internet' : 'Needs internet · all four must be ticked'}
            actions={[{ label: `Send OTP to ${mobile}`, icon: 'send', disabled: !allTicked, onPress: sendOtp }]}
          />
        ) : (
          <ActionBar
            next="Back to Customer onboarding"
            hint={locked ? 'Too many wrong tries · send a new OTP' : 'Needs internet · 6 digits'}
            actions={[
              { label: 'Change consent', onPress: () => setPhase('consent') },
              { label: 'Verify OTP', disabled: otp.length < 6 || locked || celebrating, onPress: verify },
            ]}
          />
        )
      }>
      {phase === 'consent' ? (
        <>
          <View style={styles.langRow}>
            <View style={styles.seg}>
              <SegmentedControl options={LANGUAGES} value={language} onChange={setLanguage} />
            </View>
            <AppButton
              title={reading ? 'Stop' : 'Read aloud'}
              icon="volume"
              variant="secondary"
              onPress={() => {
                if (!reading) toast.show('Reading the consent aloud (demo)', { tone: 'info', icon: 'volume' });
                setReading(r => !r);
              }}
            />
          </View>
          {language === 'hi' ? (
            <Callout tone="info" description="Hindi consent text comes from the legal team. The English text is shown until it is added." />
          ) : null}
          {CONSENTS.map(consent => {
            const expanded = open === consent.id;
            return (
              <Card key={consent.id} padded={false}>
                <View style={styles.consentRow}>
                  <View style={styles.tick}>
                    <Toggle
                      label={consent.title}
                      description="Customer agrees"
                      tag={consent.version}
                      value={ticked[consent.id]}
                      onValueChange={v => setTicked(t => ({ ...t, [consent.id]: v }))}
                    />
                  </View>
                  <Pressable
                    onPress={() => setOpen(expanded ? null : consent.id)}
                    accessibilityRole="button"
                    accessibilityLabel={`${expanded ? 'Hide' : 'Read'} ${consent.title} text`}
                    style={styles.chevron}>
                    <AppIcon name={expanded ? 'chevDown' : 'chevRight'} size={18} color={c.textSubtle} />
                  </Pressable>
                </View>
                {expanded ? <AppText variant="xs" style={styles.text}>{consent.text}</AppText> : null}
              </Card>
            );
          })}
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
              <AppText variant="xs" tone="muted">{`Sent to ${mobile}. Ask ${CUSTOMER.name} to read out the 6 digits.`}</AppText>
            </View>
            <View style={styles.otp}>
              <OtpInput
                value={otp}
                onChange={v => { setOtp(v); setWrong(false); }}
                state={celebrating ? 'success' : wrong ? 'error' : 'default'}
                autoFocus
              />
            </View>
            {celebrating ? (
              <View style={styles.success}>
                <SuccessBurst size={72} />
                <AppText variant="sm" bold tone="success">OTP verified</AppText>
              </View>
            ) : null}
            {wrong ? (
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
                disabled={resend.left > 0}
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
            description={`${CONSENTS.map(x => x.title).join(' · ')}. Text, version and language are stored with the OTP.`}
          />
        </>
      )}
    </ScreenLayout>
  );
};

export default ConsentScreen;
