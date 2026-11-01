import React, { useState } from 'react';
import { useNavigation } from '@react-navigation/native';
import { ActionBar, AppDatePicker, AppDropdown, AppTextInput, ScreenLayout, SectionCard } from '../../../../components';
import { parseDate } from '../../../../components/AppDatePicker';
import { MFI_ROUTES } from '../../../../utils/const';
import { useDiscardGuard } from '../../../../utils/hooks/useDiscardGuard';
import { maskMobile } from '../../../../utils/format';
import {
  AGE_POLICY, CUSTOMER, GENDERS, MOBILE_RE, NAME_RE, ONBOARDING_DATE, PAN_RE, PIN_RE, SERVICEABLE_PINS,
} from '../const';
import FormField, { FieldNote, FormRow, formBody } from '../FormField';
import { leaveForm, missingHint, useDirty } from '../hooks';
import MaskedInput from '../MaskedInput';
import OnboardingSteps from '../OnboardingSteps';
import { ageOn, isAgeEligible } from './const';

const NewCustomerScreen = () => {
  const navigation = useNavigation<any>();

  // Pre-filled with the demo customer; every field stays editable.
  const [name, setName] = useState(CUSTOMER.name);
  const [mobile, setMobile] = useState(CUSTOMER.mobile);
  const [gender, setGender] = useState(CUSTOMER.gender);
  const [dob, setDob] = useState(CUSTOMER.dob);
  const [pan, setPan] = useState('');
  const [pin, setPin] = useState(CUSTOMER.pin);
  const [village, setVillage] = useState(CUSTOMER.village);
  const [tried, setTried] = useState(false);
  const { allowLeave } = useDiscardGuard(useDirty({ name, mobile, gender, dob, pan, pin, village }));

  const age = ageOn(parseDate(dob), ONBOARDING_DATE);
  const ageOk = isAgeEligible(age);
  const nameOk = NAME_RE.test(name.trim());
  const mobileOk = MOBILE_RE.test(mobile);
  const panOk = !pan || PAN_RE.test(pan);
  const pinServed = pin in SERVICEABLE_PINS;
  const villageOk = village.trim().length > 1;

  const mobileError = mobileOk ? '' : mobile && !/^[6-9]/.test(mobile)
    ? 'A mobile number starts with 6, 7, 8 or 9'
    : tried ? 'Enter all 10 digits of the mobile number' : '';
  const pinError = pinServed ? '' : PIN_RE.test(pin)
    ? 'Lucknow Branch does not serve this PIN code'
    : tried ? 'Enter the 6-digit PIN code' : '';

  const blank = missingHint([['Full name', name], ['Mobile', mobile], ['Date of birth', dob], ['PIN code', pin], ['Village', village]]);

  const save = () => {
    setTried(true);
    if (nameOk && mobileOk && ageOk && panOk && pinServed && villageOk) {
      allowLeave();
      leaveForm(navigation, MFI_ROUTES.CUSTOMER_ONBOARDING);
    }
  };

  return (
    <ScreenLayout
      title="New customer"
      subtitle="Step 1 of 10 · draft kept on this phone"
      closeIcon
      banner={<OnboardingSteps current={0} />}
      footer={
        <ActionBar
          next="Customer onboarding · consent & Aadhaar next"
          hint={blank}
          actions={[{ label: 'Save & continue', disabled: !!blank, onPress: save }]}
        />
      }>
      <SectionCard title="Identity" icon="idcard" meta="* required" bodyStyle={formBody}>
        <AppTextInput
          title="Full name"
          required
          value={name}
          onChangeText={setName}
          autoCapitalize="words"
          helperText="As printed on the Aadhaar card"
          isError={tried && !nameOk}
          errorMessage="Enter the full name as printed on the Aadhaar card"
        />
        <MaskedInput
          title="Mobile"
          required
          prefix="+91"
          keyboardType="number-pad"
          maxLength={10}
          value={mobile}
          onChangeText={t => setMobile(t.replace(/\D/g, ''))}
          mask={v => (MOBILE_RE.test(v) ? maskMobile(v) : v)}
          verified={mobileOk}
          helperText="Consent OTP goes here next"
          isError={!!mobileError}
          errorMessage={mobileError}
        />
        <FormRow>
          <FormField label="Gender" required pullUp>
            <AppDropdown value={gender} options={GENDERS} onSelect={setGender} sheetTitle="Gender" />
          </FormField>
          <FormField label="Date of birth" required pullUp>
            <AppDatePicker
              value={dob}
              onChange={setDob}
              maxDate={ONBOARDING_DATE}
              isError={tried && !dob}
              errorMessage="Select the date of birth"
            />
          </FormField>
        </FormRow>
        {age !== null ? (
          <FieldNote
            ok={ageOk}
            text={ageOk
              ? `Age ${age} · policy ${AGE_POLICY.min}–${AGE_POLICY.max}`
              : `Age ${age} · only customers aged ${AGE_POLICY.min}–${AGE_POLICY.max} can be onboarded`}
          />
        ) : null}
        <AppTextInput
          title="PAN"
          optional
          placeholder="Checked in the background"
          autoCapitalize="characters"
          maxLength={10}
          value={pan}
          onChangeText={t => setPan(t.toUpperCase().replace(/[^A-Z0-9]/g, ''))}
          isError={pan.length === 10 && !panOk}
          errorMessage="PAN has 5 letters, 4 digits and 1 letter, like ABCDE1234F"
        />
      </SectionCard>

      <SectionCard title="Village" icon="mapPin" bodyStyle={formBody}>
        <FormRow>
          <AppTextInput
            title="PIN code"
            required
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
            required
            value={village}
            onChangeText={setVillage}
            autoCapitalize="words"
            isError={tried && !villageOk}
            errorMessage="Enter the village or town"
          />
        </FormRow>
        {pinServed ? <FieldNote ok text="Lucknow Branch serves this PIN" /> : null}
      </SectionCard>
    </ScreenLayout>
  );
};

export default NewCustomerScreen;
