import React, { useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import {
  ActionBar, ActionBarAction, AppIcon, AppText, Callout, Card, OtpInput, ScreenLayout, SectionCard, StatusChip, SuccessBurst, Toggle,
} from '../../../../common/components';
import { useTheme } from '../../../../common/utils/provider/themeProvider';
import { useToast } from '../../../../common/utils/provider/toastProvider';
import { maskAadhaar } from '../../../../common/utils/format';
import { hasCode } from '../../../../reduxSaga/Helper/common/apiHelper';
import { AADHAAR_OTP_CONSENTS, consentsToSend } from '../../../../reduxSaga/Helper/master/masterHelper';
import { isWrongOtp } from '../../../../reduxSaga/Helper/onboarding/onboardingHelper';
import { masterRequests } from '../../../../reduxSaga/Slice/master/masterSlice';
import { onboardingRequests } from '../../../../reduxSaga/Slice/onboarding/onboardingSlice';
import { useAppSelector } from '../../../../reduxSaga/Store';
import { ApiError } from '../../../../reduxSaga/TypeRequest/common/apiTypes';
import { TABS, goToTab } from '../../const';
import { RESEND_SECONDS, stepSubtitle } from '../const';
import FileGate from '../FileGate';
import { useCelebrate } from '../hooks';
import { useCountdown } from '../useCountdown';
import FacePhoto from '../FacePhoto';
import MaskedInput from '../MaskedInput';
import OnboardingSteps from '../OnboardingSteps';
import { useApiError, useOnboarding, useOpenNext } from '../useOnboarding';
import { groupAadhaar, isValidAadhaar } from './const';
import { styles } from './styles';

/** AADHAAR_KYC: send the UIDAI OTP (API 9), verify it (10). The verified eKYC comes back in the customer file. */
const AadhaarKycScreen = () => {
  const { theme: { themeColor: c } } = useTheme();
  const navigation = useNavigation<any>();
  const toast = useToast();
  const onApiError = useApiError();
  const openNext = useOpenNext();
  const { dispatch, file, call } = useOnboarding();
  const texts = useAppSelector(s => s.master.consentTexts);
  const sentOtp = useAppSelector(s => s.onboarding.aadhaarOtp);

  const [consent, setConsent] = useState(true);
  const [aadhaar, setAadhaar] = useState('');
  const [revealed, setRevealed] = useState(false);
  const [otpSent, setOtpSent] = useState(false);
  const [otp, setOtp] = useState('');
  const [otpError, setOtpError] = useState<ApiError | null>(null);
  /** DUPLICATE_AADHAAR: this person is another customer already; only the manager can help. */
  const [duplicate, setDuplicate] = useState<string | null>(null);
  const resend = useCountdown(RESEND_SECONDS);
  const { celebrating, celebrate } = useCelebrate();
  const [celebrated, setCelebrated] = useState(false);

  // The Aadhaar consent version (API 6) is sent with the OTP request.
  // Same language as the consent screen: each one has its own text and version.
  const language = file?.consent?.language ?? 'en';
  const textsLanguage = useAppSelector(s => s.master.consentLanguage);
  const textsReady = texts.length > 0 && textsLanguage === language;
  useEffect(() => {
    if (!textsReady) dispatch(masterRequests.fetchConsentTexts(language));
  }, [textsReady, language, dispatch]);

  if (!file) return <FileGate title="Aadhaar KYC" />;
  const consentText = textsReady ? texts.find(t => t.type === 'aadhaar_ekyc') : undefined;

  const ekyc = file.aadhaar;
  // Already verified (resume), or the success moment has played.
  const verified = !!ekyc && (!celebrating || celebrated);
  const aadhaarOk = isValidAadhaar(aadhaar);
  const aadhaarBad = aadhaar.length === 12 && !aadhaarOk;
  const sending = call('sendAadhaarOtp').loading;
  const verifying = call('verifyAadhaarOtp').loading;

  const changeAadhaar = (t: string) => {
    setAadhaar(t.replace(/\D/g, '').slice(0, 12));
    // A new number needs a new OTP.
    setOtpSent(false);
    setOtp('');
    setOtpError(null);
  };
  const sendOtp = () => {
    setOtp('');
    setOtpError(null);
    dispatch(onboardingRequests.sendAadhaarOtp(
      { aadhaarNumber: aadhaar, consents: consentsToSend(texts, AADHAAR_OTP_CONSENTS) },
      {
        onSuccess: r => {
          setOtpSent(true);
          resend.restart(r.resendAfterSec);
          toast.show(`OTP sent to the mobile linked with Aadhaar ${maskAadhaar(r.aadhaarLast4)}`);
        },
        onError: onApiError,
      },
    ));
  };
  const verifyOtp = () => {
    dispatch(onboardingRequests.verifyAadhaarOtp(otp, {
      onSuccess: () => celebrate(() => setCelebrated(true)),
      onError: e => {
        if (isWrongOtp(e) || hasCode(e, 'OTP_LOCKED')) setOtpError(e);
        else if (hasCode(e, 'DUPLICATE_AADHAAR')) setDuplicate(e.message);
        else if (hasCode(e, 'VERIFICATION_NOT_FOUND', 'VERIFICATION_NOT_PENDING', 'NO_AADHAAR_OTP')) {
          // That OTP is gone: send a new one.
          setOtpSent(false);
          setOtp('');
          toast.show(`${e.message} Send the OTP again.`, { tone: 'warning' });
        } else onApiError(e); // AADHAAR_MISMATCH opens the customer form to fix name / DOB
      },
    }));
  };

  // The live photo can be switched off on the panel (`fields.livePhoto` hidden): the Aadhaar is then the KYC.
  const livePhoto = file.nextAction?.screen === 'FACE_MATCH';
  const action: ActionBarAction = verified
    ? { label: livePhoto ? 'Take live photo' : 'Continue', icon: livePhoto ? 'scanFace' : 'arrowRight', onPress: () => openNext(file, 'navigate') }
    : otpSent
      ? { label: 'Verify OTP', disabled: !consent || otp.length < 6 || celebrating || hasCode(otpError, 'OTP_LOCKED'), loading: verifying, onPress: verifyOtp }
      : { label: 'Send OTP', icon: 'send', disabled: !consent || !aadhaarOk || !consentText, loading: sending, onPress: sendOtp };
  const hint = verified
    ? undefined
    : !consent
      ? 'Tick the Aadhaar consent to continue'
      : otpSent
        ? 'Needs internet · enter the 6-digit OTP'
        : aadhaarOk
          ? 'Needs internet · the OTP goes to the Aadhaar mobile'
          : 'Enter the 12-digit Aadhaar number to send the OTP';
  const otpErrorText = otpError
    ? otpError.triesLeft !== undefined ? `That OTP is not correct. ${otpError.triesLeft} left.` : otpError.message
    : '';

  return (
    <ScreenLayout
      title="Aadhaar KYC"
      subtitle={stepSubtitle(file.customer.name)}
      banner={<OnboardingSteps current={2} />}
      footer={<ActionBar layout="row" next={verified && livePhoto ? 'Face match · live photo' : undefined} hint={hint} actions={duplicate ? [{ label: 'Back to customers', onPress: () => goToTab(navigation, TABS.CUSTOMERS) }] : otpSent && !verified ? [{ label: 'Change number', onPress: () => changeAadhaar('') }, action] : [action]} />}>
      {duplicate ? <Callout tone="danger" icon="xOct" title="Already a LoanSetu customer" description={duplicate} /> : null}
      {verified ? null : (
        <Card padded={false} style={styles.consent}>
          <Toggle
            label="Aadhaar consent"
            description={consentText?.text ?? 'KYC for this loan only'}
            tag={consentText?.version}
            value={consent}
            onValueChange={setConsent}
          />
        </Card>
      )}

      {verified ? null : (
        <View style={styles.field}>
          <MaskedInput
            title="Aadhaar number"
            required
            placeholder="12 digits"
            keyboardType="number-pad"
            maxLength={14}
            locked={otpSent}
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
              <Pressable onPress={sendOtp} disabled={sending} accessibilityRole="button">
                <AppText variant="sm" bold style={styles.link}>Resend OTP</AppText>
              </Pressable>
            )}
          </View>
          <OtpInput
            value={otp}
            onChange={v => { setOtp(v); setOtpError(null); }}
            state={celebrating ? 'success' : otpError ? 'error' : 'default'}
            autoFocus
          />
          {celebrating ? (
            <View style={styles.success}>
              <SuccessBurst size={72} />
              <AppText variant="sm" bold tone="success">Aadhaar verified</AppText>
            </View>
          ) : null}
          {otpError ? (
            <View style={styles.error}>
              <AppIcon name="xCircle" size={16} color={c.tone.danger.fg} />
              <AppText variant="xs" bold tone="danger" style={styles.errorText}>{otpErrorText}</AppText>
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
                <AppText variant="body" bold>{ekyc!.name}</AppText>
                <AppText variant="xs" num>{`${file.customer.dobLabel} · ${ekyc!.gender === 'F' ? 'Female' : ekyc!.gender === 'M' ? 'Male' : ekyc!.gender}`}</AppText>
                <AppText variant="xs">{ekyc!.address}</AppText>
              </View>
            </View>
            <View style={styles.chips}>
              <StatusChip label={maskAadhaar(ekyc!.aadhaarLast4 ?? sentOtp?.aadhaarLast4 ?? '')} icon="fingerprint" keepCase />
              <StatusChip label={`Aadhaar ${ekyc!.mode}`} icon="smartphone" keepCase />
              {file.vendorMode === 'mock' ? <StatusChip label="MOCK" icon="sparkle" dashed /> : null}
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
