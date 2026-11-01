import React, { useState } from 'react';
import { Pressable, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import {
  ActionBar, ActionBarAction, AppIcon, AppText, Card, OtpInput, ScreenLayout, SectionCard, StatusChip, SuccessBurst, Toggle,
} from '../../../../components';
import { useTheme } from '../../../../utils/provider/themeProvider';
import { useToast } from '../../../../utils/provider/toastProvider';
import { MFI_ROUTES } from '../../../../utils/const';
import { maskAadhaar } from '../../../../utils/format';
import { CUSTOMER, DEMO_OTP, RESEND_SECONDS, stepSubtitle } from '../const';
import { useCelebrate } from '../hooks';
import { useCountdown } from '../useCountdown';
import FacePhoto from '../FacePhoto';
import MaskedInput from '../MaskedInput';
import OnboardingSteps from '../OnboardingSteps';
import { AADHAAR_CONSENT, AADHAAR_RESULT, DEMO_AADHAAR, groupAadhaar, isValidAadhaar } from './const';
import { styles } from './styles';

const AadhaarKycScreen = () => {
  const navigation = useNavigation<any>();
  const { theme: { themeColor: c } } = useTheme();
  const toast = useToast();

  const [consent, setConsent] = useState(true);
  const [aadhaar, setAadhaar] = useState(DEMO_AADHAAR);
  const [revealed, setRevealed] = useState(false);
  const [otpSent, setOtpSent] = useState(false);
  const [otp, setOtp] = useState('');
  const [wrongOtp, setWrongOtp] = useState(false);
  const [verified, setVerified] = useState(false);
  const resend = useCountdown(RESEND_SECONDS);
  const { celebrating, celebrate } = useCelebrate();

  const aadhaarOk = isValidAadhaar(aadhaar);
  const aadhaarBad = aadhaar.length === 12 && !aadhaarOk;

  const changeAadhaar = (t: string) => {
    setAadhaar(t.replace(/\D/g, '').slice(0, 12));
    // A new number needs a new OTP.
    setOtpSent(false);
    setOtp('');
    setWrongOtp(false);
  };
  const sendOtp = () => {
    setOtp('');
    setWrongOtp(false);
    setOtpSent(true);
    resend.restart();
    toast.show('OTP sent to the mobile linked with Aadhaar');
  };
  const verifyOtp = () => {
    if (otp === DEMO_OTP) celebrate(() => setVerified(true));
    else setWrongOtp(true);
  };

  const action: ActionBarAction = verified
    ? { label: 'Take live photo', icon: 'scanFace', disabled: !consent, onPress: () => navigation.navigate(MFI_ROUTES.FACE_MATCH) }
    : otpSent
      ? { label: 'Verify OTP', disabled: !consent || otp.length < 6 || celebrating, onPress: verifyOtp }
      : { label: 'Send OTP', icon: 'send', disabled: !consent || !aadhaarOk, onPress: sendOtp };
  const hint = !consent
    ? 'Tick the Aadhaar consent to continue'
    : verified
      ? undefined
      : otpSent
        ? 'Needs internet · enter the 6-digit OTP'
        : aadhaarOk
          ? 'Needs internet · the OTP goes to the Aadhaar mobile'
          : 'Enter the 12-digit Aadhaar number to send the OTP';

  return (
    <ScreenLayout
      title="Aadhaar KYC"
      subtitle={stepSubtitle(CUSTOMER.name)}
      banner={<OnboardingSteps current={2} />}
      footer={<ActionBar next={verified ? 'Face match · live photo' : undefined} hint={hint} actions={[action]} />}>
      <Card padded={false} style={styles.consent}>
        <Toggle
          label="Aadhaar consent"
          description="KYC for this loan only"
          tag={AADHAAR_CONSENT.version}
          value={consent}
          onValueChange={setConsent}
        />
      </Card>

      {verified ? null : (
        <View style={styles.field}>
          <MaskedInput
            title="Aadhaar number"
            required
            keyboardType="number-pad"
            maxLength={14}
            value={groupAadhaar(aadhaar)}
            onChangeText={changeAadhaar}
            mask={v => (v.length === 14 ? maskAadhaar(v.slice(-4)) : v)}
            revealed={revealed}
            rightIcon={revealed ? 'eye-outline' : 'eye-off-outline'}
            rightOnPress={() => setRevealed(r => !r)}
            helperText={aadhaarOk ? 'Checksum valid · sent once, never stored' : 'Enter the 12 digits · sent once, never stored'}
            helperTone={aadhaarOk ? 'success' : 'default'}
            isError={aadhaarBad}
            errorMessage="This Aadhaar number is not valid. Check the 12 digits and try again."
          />
        </View>
      )}

      {otpSent && !verified ? (
        <Card>
          <View style={styles.otpHead}>
            <AppText variant="sm" style={styles.otpLabel}>UIDAI OTP</AppText>
            {resend.left > 0 ? (
              <AppText variant="xs" tone="muted" num>{`To Aadhaar mobile · resend ${resend.label}`}</AppText>
            ) : (
              <Pressable onPress={sendOtp} accessibilityRole="button">
                <AppText variant="sm" bold style={styles.link}>Resend OTP</AppText>
              </Pressable>
            )}
          </View>
          <OtpInput
            value={otp}
            onChange={v => { setOtp(v); setWrongOtp(false); }}
            state={celebrating ? 'success' : wrongOtp ? 'error' : 'default'}
          />
          {celebrating ? (
            <View style={styles.success}>
              <SuccessBurst size={72} />
              <AppText variant="sm" bold tone="success">Aadhaar verified</AppText>
            </View>
          ) : null}
          {wrongOtp ? (
            <View style={styles.error}>
              <AppIcon name="xCircle" size={16} color={c.tone.danger.fg} />
              <AppText variant="xs" bold tone="danger" style={styles.errorText}>That OTP is not correct. Check the digits and try again.</AppText>
            </View>
          ) : null}
        </Card>
      ) : null}

      {verified ? (
        <>
          <SectionCard
            title="Aadhaar eKYC"
            icon="shieldCheck"
            titleStyle="bold"
            meta={<StatusChip label="Verified" tone="success" icon="shieldCheck" />}>
            <View style={styles.person}>
              <FacePhoto width={64} height={86} />
              <View style={styles.personText}>
                <AppText variant="body" bold>{AADHAAR_RESULT.name}</AppText>
                <AppText variant="xs" num>{AADHAAR_RESULT.line}</AppText>
                <AppText variant="xs">{AADHAAR_RESULT.address}</AppText>
              </View>
            </View>
            <View style={styles.chips}>
              <StatusChip label={maskAadhaar(CUSTOMER.aadhaarLast4)} icon="fingerprint" keepCase />
              <StatusChip label="Aadhaar OTP" icon="smartphone" keepCase />
              <StatusChip label="MOCK" icon="sparkle" dashed />
            </View>
            <AppText variant="caption" tone="muted">The photo is used for the face match next</AppText>
          </SectionCard>
          <View style={styles.footnote}>
            <AppIcon name="lock" size={14} color={c.textMuted} />
            <AppText variant="caption" tone="muted" style={styles.footnoteText}>
              Only the last 4 digits and the UIDAI reference are kept. Name and DOB lock now.
            </AppText>
          </View>
        </>
      ) : null}
    </ScreenLayout>
  );
};

export default AadhaarKycScreen;
