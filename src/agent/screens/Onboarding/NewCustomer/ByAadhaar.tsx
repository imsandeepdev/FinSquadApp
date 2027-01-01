import { useRoute } from '@react-navigation/native';
import React, { useEffect, useState } from 'react';
import { Image, Pressable, StyleSheet, View } from 'react-native';
import {
  ActionBar, ActionBarAction, AppIcon, AppText, AppTextInput, Callout, Card, KeyValueList, OtpInput, ScreenLayout, SectionCard, StatusChip, Toggle,
} from '../../../../common/components';
import { responsiveSize as rs } from '../../../../common/res';
import { useDiscardGuard } from '../../../../common/utils/hooks/useDiscardGuard';
import { maskAadhaar, maskMobile } from '../../../../common/utils/format';
import { useTheme } from '../../../../common/utils/provider/themeProvider';
import { useToast } from '../../../../common/utils/provider/toastProvider';
import { hasCode, isSessionError } from '../../../../reduxSaga/Helper/common/apiHelper';
import { AADHAAR_OTP_CONSENTS, consentsToSend, isFullPincode } from '../../../../reduxSaga/Helper/master/masterHelper';
import { aadhaarLines, pinProblem } from '../../../../reduxSaga/Helper/onboarding/onboardingHelper';
import { masterRequests } from '../../../../reduxSaga/Slice/master/masterSlice';
import { onboardingActions, onboardingRequests } from '../../../../reduxSaga/Slice/onboarding/onboardingSlice';
import { useAppSelector } from '../../../../reduxSaga/Store';
import { ApiError } from '../../../../reduxSaga/TypeRequest/common/apiTypes';
import { AadhaarCard, AadhaarOtpResponse } from '../../../../reduxSaga/TypeRequest/onboarding';
import { groupAadhaar, isValidAadhaar } from '../AadhaarKyc/const';
import { MOBILE_RE, PIN_RE, RESEND_SECONDS } from '../const';
import FacePhoto from '../FacePhoto';
import { FieldNote, FormRow, formBody } from '../FormField';
import MaskedInput from '../MaskedInput';
import OnboardingSteps from '../OnboardingSteps';
import SaveError from '../SaveError';
import SchemeField, { schemeId } from '../SchemeField';
import { useCountdown } from '../useCountdown';
import { useApiError, useOnboarding, useOpenNext, useSaveErrors } from '../useOnboarding';

interface Props {
  /** No internet, or no Aadhaar OTP can come: the form typed by hand. */
  onByHand: () => void;
}

/**
 * NEW_CUSTOMER, Aadhaar first (27 Dec 2026). Aadhaar number and consent (89), the OTP of the mobile linked with the Aadhaar (90), then the
 * card of what the Aadhaar says, and under it the customer's own mobile (5). Nothing of the card can be changed.
 * The full number is sent once with 89; the phone never keeps or logs it.
 */
const ByAadhaar: React.FC<Props> = ({ onByHand }) => {
  const { theme: { themeColor: c } } = useTheme();
  const toast = useToast();
  const onApiError = useApiError();
  const openNext = useOpenNext();
  const { dispatch, call } = useOnboarding();
  const texts = useAppSelector(s => s.master.consentTexts);
  const pincode = useAppSelector(s => s.master.pincode);
  const pinCall = useAppSelector(s => s.master.status.checkPincode);

  const [consent, setConsent] = useState(true);
  const [aadhaar, setAadhaar] = useState('');
  const [revealed, setRevealed] = useState(false);
  const [sent, setSent] = useState<AadhaarOtpResponse | null>(null);
  const [sendError, setSendError] = useState<ApiError | null>(null);
  const [otp, setOtp] = useState('');
  const [otpError, setOtpError] = useState<ApiError | null>(null);
  const [card, setCard] = useState<AadhaarCard | null>(null);
  /** DUPLICATE_AADHAAR: another officer's customer. */
  const [duplicate, setDuplicate] = useState<string | null>(null);
  // From a business lead ("Start the KYC"): the lead's mobile is filled in, so the customer made here closes that lead.
  const [mobile, setMobile] = useState<string>(useRoute<any>().params?.mobile ?? '');
  const [pin, setPin] = useState('');
  const [village, setVillage] = useState('');
  const [scheme, setScheme] = useState('');
  const [tried, setTried] = useState(false);
  const resend = useCountdown(RESEND_SECONDS);
  const values = { mobile, pin, village };
  const { fieldError: serverField, formError, clearErrors, dismiss, onError } = useSaveErrors({ ...values, scheme });
  const { allowLeave } = useDiscardGuard(!!aadhaar || !!sent || !!card);

  // A new customer starts a fresh file; the consent text and its version (6) go with the OTP request.
  useEffect(() => {
    dispatch(onboardingActions.resetOnboarding());
    dispatch(masterRequests.fetchConsentTexts());
  }, [dispatch]);

  // API 4 once the PIN of where the customer lives now has 6 digits.
  useEffect(() => {
    if (isFullPincode(pin)) dispatch(masterRequests.checkPincode(pin));
  }, [pin, dispatch]);

  const consentText = texts.find(t => t.type === 'aadhaar_ekyc');
  const aadhaarOk = isValidAadhaar(aadhaar);
  const sending = call('newAadhaarOtp').loading;
  const verifying = call('newAadhaarVerify').loading;
  const saving = call('createCustomer').loading;
  const opening = call('getCustomer').loading;

  const changeAadhaar = (t: string) => {
    setAadhaar(t.replace(/\D/g, '').slice(0, 12));
    setSent(null);
    setSendError(null);
    setOtp('');
    setOtpError(null);
    setDuplicate(null); // that was the other number
  };
  const sendOtp = () => {
    setOtp('');
    setOtpError(null);
    setSendError(null);
    dispatch(onboardingRequests.newAadhaarOtp(
      { aadhaarNumber: aadhaar, consents: consentsToSend(texts, AADHAAR_OTP_CONSENTS) },
      {
        onSuccess: r => {
          setSent(r);
          setRevealed(false);
          resend.restart(r.resendAfterSec);
          toast.show(`OTP sent to the mobile linked with Aadhaar ${maskAadhaar(r.aadhaarLast4)}`);
        },
        // Shown on the screen, with the way to the form typed by hand. A 401 opens Login.
        onError: e => (isSessionError(e) ? onApiError(e) : setSendError(e)),
      },
    ));
  };
  const verifyOtp = () => {
    if (!sent) return;
    dispatch(onboardingRequests.newAadhaarVerify({ verificationId: sent.verificationId, otp }, {
      onSuccess: res => {
        setCard(res);
        // The number is not needed any more: only its last 4 digits stay on the screen.
        setAadhaar('');
      },
      onError: e => {
        if (hasCode(e, 'OTP_EXPIRED', 'VERIFICATION_NOT_FOUND', 'VERIFICATION_NOT_PENDING')) {
          setSent(null);
          setOtp('');
          toast.show(`${e.message} Send the OTP again.`, { tone: 'warning' });
        } else if (hasCode(e, 'OTP_INVALID', 'OTP_INCORRECT', 'OTP_LOCKED')) setOtpError(e);
        else if (hasCode(e, 'DUPLICATE_AADHAAR')) setDuplicate(e.message);
        else if (hasCode(e, 'AADHAAR_NO_DETAILS')) {
          toast.show(e.message, { tone: 'warning' });
          onByHand();
        } else onApiError(e);
      },
    }));
  };

  const elsewhere = !!card && !card.place.served;
  const mobileOk = MOBILE_RE.test(mobile);
  const pinChecked = pincode?.pincode === pin ? pincode : null;
  const pinServed = !!pinChecked && !pinProblem(pinChecked);
  const villageOk = village.trim().length > 1;
  const mobileError = serverField('mobile') || (mobileOk ? '' : mobile && !/^[6-9]/.test(mobile)
    ? 'A mobile number starts with 6, 7, 8 or 9'
    : tried ? 'Enter all 10 digits of the mobile number' : '');
  const pinError = serverField('pin') || (
    !PIN_RE.test(pin) ? (tried ? 'Enter the 6-digit PIN code' : '')
      : pinCall?.loading ? ''
        : hasCode(pinCall?.error, 'PINCODE_UNKNOWN') ? pinCall!.error!.message
          : pinProblem(pinChecked) ?? '');

  const save = () => {
    setTried(true);
    clearErrors();
    if (!card || !mobileOk || (elsewhere && !(pinServed && villageOk))) return;
    const body = { verificationId: card.verificationId, mobile, ...(elsewhere ? { pin, village: village.trim() } : {}), productId: schemeId(scheme) };
    dispatch(onboardingRequests.createCustomer(body, {
      onSuccess: res => {
        allowLeave();
        if (res.resumed) toast.show(`${res.customer.name} was already started · continuing that file`, { tone: 'info' });
        openNext(res);
      },
      onError: e => (hasCode(e, 'DUPLICATE_AADHAAR') ? setDuplicate(e.message) : onError(body)(e)),
    }));
  };
  const openHers = () => {
    if (!card?.customer) return;
    dispatch(onboardingRequests.getCustomer(card.customer.id, {
      onSuccess: res => {
        allowLeave();
        openNext(res);
      },
      onError: onApiError,
    }));
  };

  const action: ActionBarAction = card
    ? card.customer
      ? { label: 'Open the customer', loading: opening, onPress: openHers }
      : { label: 'Save & continue', disabled: !!card.problem || !!duplicate || !mobile || (elsewhere && !(pin && village)), loading: saving, onPress: save }
    : sent
      ? { label: 'Verify OTP', disabled: !consent || otp.length < 6 || hasCode(otpError, 'OTP_LOCKED') || !!duplicate, loading: verifying, onPress: verifyOtp }
      : { label: 'Send OTP', icon: 'send', disabled: !consent || !aadhaarOk || !consentText, loading: sending, onPress: sendOtp };
  const hint = card
    ? formError ? <SaveError error={formError} onClose={dismiss} /> : card.customer || card.problem ? undefined : 'Needs internet · the consent OTP goes to this mobile next'
    : !consent ? 'Tick the Aadhaar consent to continue'
      : sent ? 'Needs internet · enter the 6-digit OTP'
        : aadhaarOk ? 'Needs internet · the OTP goes to the mobile linked with the Aadhaar'
          : 'Enter the 12-digit Aadhaar number to send the OTP';
  const otpErrorText = otpError
    ? otpError.triesLeft !== undefined && !hasCode(otpError, 'OTP_LOCKED') ? `That OTP is not correct. ${otpError.triesLeft} left.` : otpError.message
    : '';
  const person = card?.person;

  return (
    <ScreenLayout
      title="New customer"
      subtitle="Step 1 of 10 · starts with the Aadhaar"
      closeIcon
      banner={<OnboardingSteps current={0} aadhaarFirst />}
      footer={
        <ActionBar
          layout="row"
          next={card && !card.customer ? 'Consent & mobile OTP next' : undefined}
          hint={hint}
          actions={sent && !card ? [{ label: 'Change number', onPress: () => changeAadhaar('') }, action] : [action]}
        />
      }>
      {duplicate ? <Callout tone="danger" icon="xOct" title="Already a LoanSetu customer" description={duplicate} /> : null}

      {card ? null : (
        <>
          <Card padded={false} style={styles.consent}>
            <Toggle
              label="Aadhaar consent"
              description={consentText?.text ?? 'KYC for this loan only'}
              tag={consentText?.version}
              value={consent}
              onValueChange={setConsent}
            />
          </Card>
          <View style={styles.field}>
            <MaskedInput
              title="Aadhaar number"
              required
              placeholder="12 digits"
              keyboardType="number-pad"
              maxLength={14}
              locked={!!sent}
              value={groupAadhaar(aadhaar)}
              onChangeText={changeAadhaar}
              mask={v => (v.length === 14 ? maskAadhaar(v.slice(-4)) : v)}
              revealed={revealed && !sent}
              rightIcon={sent ? undefined : revealed ? 'eye-outline' : 'eye-off-outline'}
              rightOnPress={() => setRevealed(r => !r)}
              helperText={aadhaarOk ? 'Checksum valid · sent once, never stored' : 'Enter the 12 digits · sent once, never stored'}
              helperTone={aadhaarOk ? 'success' : 'default'}
              isError={(aadhaar.length === 12 && !aadhaarOk) || !!sendError?.fields?.aadhaarNumber}
              errorMessage={sendError?.fields?.aadhaarNumber || 'This Aadhaar number is not valid. Check the 12 digits and try again.'}
            />
          </View>
          {sendError && !sendError.fields?.aadhaarNumber ? (
            <Callout
              tone={sendError.status === 0 ? 'warning' : 'danger'}
              icon="alert"
              description={sendError.message}
              action={{ label: 'Enter the details by hand', onPress: onByHand }}
            />
          ) : null}
        </>
      )}

      {sent && !card ? (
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
          <OtpInput value={otp} onChange={v => { setOtp(v); setOtpError(null); }} state={otpError ? 'error' : 'default'} autoFocus />
          {otpError ? (
            <View style={styles.error}>
              <AppIcon name="xCircle" size={16} color={c.tone.danger.fg} />
              <AppText variant="xs" bold tone="danger" style={styles.errorText}>{otpErrorText}</AppText>
            </View>
          ) : null}
        </Card>
      ) : null}

      {card && person ? (
        <>
          <SectionCard
            title="From the Aadhaar"
            icon="shieldCheck"
            titleStyle="bold"
            meta={<StatusChip label="Verified" tone="success" icon="shieldCheck" />}>
            <View style={styles.person}>
              {person.photo ? <Image source={{ uri: person.photo }} style={[styles.photo, { borderColor: c.borderColor }]} accessibilityLabel="Aadhaar photo" /> : <FacePhoto width={64} height={86} />}
              <View style={styles.personText}>
                <AppText variant="body" bold>{person.name}</AppText>
                <StatusChip label={maskAadhaar(person.aadhaarLast4)} icon="fingerprint" keepCase />
              </View>
            </View>
            <KeyValueList divided items={aadhaarLines(person)} />
            <AppText variant="caption" tone="muted">Check these with the customer. They come from the Aadhaar and cannot be changed here.</AppText>
          </SectionCard>

          {card.problem ? <Callout tone="danger" icon="xOct" description={card.problem} /> : null}
          {card.customer ? (
            <Callout tone="info" icon="user" title="Already your customer" description={`${card.customer.name} is on your list. Open the file, do not add a new one.`} />
          ) : card.problem ? null : (
            <>
              {elsewhere ? (
                <SectionCard title="Lives now at" icon="mapPin" bodyStyle={formBody}>
                  {card.place.message ? <FieldNote ok={false} text={card.place.message} /> : null}
                  <FormRow>
                    <AppTextInput
                      title="PIN code"
                      required
                      placeholder="6 digits"
                      keyboardType="number-pad"
                      maxLength={6}
                      value={pin}
                      onChangeText={t => setPin(t.replace(/\D/g, ''))}
                      verified={pinServed}
                      isError={!!pinError}
                      errorMessage={pinError}
                    />
                    <AppTextInput
                      title="Village / town"
                      maxLength={200}
                      required
                      placeholder="Village"
                      value={village}
                      onChangeText={setVillage}
                      autoCapitalize="words"
                      isError={!!serverField('village') || (tried && !villageOk)}
                      errorMessage={serverField('village') || 'Enter the village or town'}
                    />
                  </FormRow>
                  {pinServed ? <FieldNote ok text={pinChecked!.message} /> : null}
                  <AppText variant="caption" tone="muted">The address of the Aadhaar becomes the permanent address.</AppText>
                </SectionCard>
              ) : null}
              <View style={styles.field}>
                <MaskedInput
                  title="Customer’s own mobile"
                  required
                  placeholder="10 digits"
                  prefix="+91"
                  keyboardType="number-pad"
                  maxLength={10}
                  value={mobile}
                  onChangeText={t => setMobile(t.replace(/\D/g, ''))}
                  mask={v => (MOBILE_RE.test(v) ? maskMobile(v) : v)}
                  verified={mobileOk && !serverField('mobile')}
                  helperText="Any number of the customer · the consent OTP goes here next"
                  isError={!!mobileError}
                  errorMessage={mobileError}
                />
                <SchemeField value={scheme} onChange={setScheme} error={serverField('productId')} />
              </View>
            </>
          )}
        </>
      ) : null}

      {card ? null : (
        <Pressable onPress={onByHand} accessibilityRole="button" style={styles.byHand}>
          <AppText variant="sm" bold style={styles.link}>No Aadhaar OTP? Enter the details by hand</AppText>
        </Pressable>
      )}
    </ScreenLayout>
  );
};

const styles = StyleSheet.create({
  consent: { padding: rs(11), paddingHorizontal: rs(14) },
  // The input adds its own 12px top margin on top of the screen's 12px gap.
  field: { marginTop: -rs(12) },
  otpHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: rs(8), marginBottom: rs(10) },
  otpLabel: { fontWeight: '500' },
  error: { flexDirection: 'row', alignItems: 'center', gap: rs(6), marginTop: rs(10) },
  errorText: { flex: 1 },
  link: { textDecorationLine: 'underline' },
  person: { flexDirection: 'row', alignItems: 'center', gap: rs(12) },
  personText: { flex: 1, gap: rs(6), alignItems: 'flex-start' },
  photo: { width: rs(64), height: rs(86), borderRadius: rs(8), borderWidth: 1 },
  byHand: { alignSelf: 'center', paddingVertical: rs(8) },
});

export default ByAadhaar;
