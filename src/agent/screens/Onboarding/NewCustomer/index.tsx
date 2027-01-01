import React, { useEffect, useMemo, useState } from 'react';
import { useNavigation, useRoute } from '@react-navigation/native';
import { ActionBar, AppDatePicker, AppDropdown, AppTextInput, ScreenLayout, SectionCard } from '../../../../common/components';
import { parseDate } from '../../../../common/components/AppDatePicker';
import { useDiscardGuard } from '../../../../common/utils/hooks/useDiscardGuard';
import { maskMobile } from '../../../../common/utils/format';
import { useToast } from '../../../../common/utils/provider/toastProvider';
import { hasCode } from '../../../../reduxSaga/Helper/common/apiHelper';
import { fieldRules } from '../../../../reduxSaga/Helper/common/fieldHelper';
import { isFullPincode, toDropdownOptions } from '../../../../reduxSaga/Helper/master/masterHelper';
import { existingCustomerId, pinProblem } from '../../../../reduxSaga/Helper/onboarding/onboardingHelper';
import { masterRequests } from '../../../../reduxSaga/Slice/master/masterSlice';
import { onboardingActions, onboardingRequests } from '../../../../reduxSaga/Slice/onboarding/onboardingSlice';
import { useAppSelector } from '../../../../reduxSaga/Store';
import { CustomerFormBody } from '../../../../reduxSaga/TypeRequest/onboarding';
import { AGE_POLICY, GENDERS, MOBILE_RE, NAME_RE, PAN_RE, PIN_RE } from '../const';
import FormField, { FieldNote, FormRow, formBody } from '../FormField';
import { missingHint, useDirty } from '../hooks';
import { useFormDraft } from '../../useFormDraft';
import MaskedInput from '../MaskedInput';
import OnboardingSteps from '../OnboardingSteps';
import { onboardingApi } from '../../../../reduxSaga/Request/onboarding';
import SaveError from '../SaveError';
import SchemeField, { schemeId } from '../SchemeField';
import { useOnboarding, useOpenNext, useSaveErrors } from '../useOnboarding';
import ByAadhaar from './ByAadhaar';
import { ageOn } from './const';

/**
 * NEW_CUSTOMER typed by hand. New: blank form, Save = API 5 (create, or resume when this agent started her before).
 * Edit (route param `edit`, the pen icon): the open customer's details, Save = PATCH with the changed fields;
 * mobile locks after the OTP, name and DOB after Aadhaar.
 */
const CustomerForm = () => {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const toast = useToast();
  const openNext = useOpenNext();
  const { dispatch, file, call } = useOnboarding();
  const edit = !!route.params?.edit && !!file;
  const source = edit ? file!.customer : null;

  const lookups = useAppSelector(s => s.master.lookups);
  const pincode = useAppSelector(s => s.master.pincode);
  const pinCall = useAppSelector(s => s.master.status.checkPincode);

  const [name, setName] = useState(source?.name ?? '');
  const [mobile, setMobile] = useState<string>(source?.mobile ?? route.params?.mobile ?? '');
  const [gender, setGender] = useState(source?.gender ?? '');
  const [dob, setDob] = useState(source?.dob ?? '');
  const [pan, setPan] = useState(source?.pan ?? '');
  const [pin, setPin] = useState(source?.pin ?? '');
  const [village, setVillage] = useState(source?.village ?? '');
  const savedScheme = edit && file!.customer.scheme ? String(file!.customer.scheme.id) : '';
  const [scheme, setScheme] = useState(savedScheme);
  const [tried, setTried] = useState(false);
  const values = { name, mobile, gender, dob, pan, pin, village };
  const { fieldError: serverField, formError, clearErrors, dismiss, onError, blame } = useSaveErrors({ ...values, scheme });
  // "Already your customer, with another mobile or PAN" does not say which one is hers already. Her file does: the mobile when it is
  // the same, else the PAN. Read straight from the API: through the store it would become the open customer of this form.
  const existing = existingCustomerId(formError);
  useEffect(() => {
    if (existing === null) return;
    let open = true;
    onboardingApi.getCustomer(existing).then(
      other => {
        const key = other.customer.mobile === mobile ? 'mobile' : pan ? 'pan' : null;
        if (open && key) blame({ [key]: `Already on your customer ${other.customer.name} · ${other.customer.customerNo}` });
      },
      () => undefined, // not readable: the card with "Open that customer" stays
    );
    return () => {
      open = false;
    };
    // The values are those of the refused save: typing clears the error, and with it `existing`.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [existing]);
  const dirty = useDirty({ ...values, scheme });
  const { allowLeave } = useDiscardGuard(dirty);
  // The PAN is not kept on the phone.
  useFormDraft(edit ? null : 'newCustomer', { name, mobile, gender, dob, pin, village }, dirty, d => {
    setName(d.name);
    setMobile(d.mobile);
    setGender(d.gender);
    setDob(d.dob);
    setPin(d.pin);
    setVillage(d.village);
  });

  // A new customer starts a fresh file; edit keeps the open one.
  useEffect(() => {
    if (!edit) dispatch(onboardingActions.resetOnboarding());
  }, [edit, dispatch]);

  // API 3 again on every open: whether the PAN shows is a panel setting that can change after the login.
  useEffect(() => {
    dispatch(masterRequests.fetchLookups());
  }, [dispatch]);

  // API 4 once the PIN has 6 digits.
  useEffect(() => {
    if (isFullPincode(pin)) dispatch(masterRequests.checkPincode(pin));
  }, [pin, dispatch]);

  const limits = { min: lookups?.limits.ageMin ?? AGE_POLICY.min, max: lookups?.limits.ageMax ?? AGE_POLICY.max };
  const genders = lookups?.gender.length ? toDropdownOptions(lookups.gender) : GENDERS;
  const locks = source ? source.locked : undefined;
  // The PAN's level comes from the admin panel; until the lookups arrive it is optional.
  // A chosen scheme has its own form.
  const rules = fieldRules(lookups?.schemes?.find(s => String(s.id) === scheme)?.fields ?? lookups?.fields ?? { pan: 'optional' });

  const age = ageOn(parseDate(dob), new Date());
  const ageOk = age !== null && age >= limits.min && age <= limits.max;
  const nameOk = NAME_RE.test(name.trim());
  const mobileOk = MOBILE_RE.test(mobile);
  // A locked PAN comes back masked and is never sent.
  const panOk = !!locks?.ids || !pan || PAN_RE.test(pan);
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

  const blank = missingHint([['Full name', name], ['Mobile', mobile], ['Gender', gender], ['Date of birth', dob], ['PAN', rules.needed('pan') ? pan : 'not needed'], ['PIN code', pin], ['Village', village]]);
  const saving = call(edit ? 'updateCustomer' : 'createCustomer').loading;

  const save = () => {
    setTried(true);
    clearErrors();
    if (!(nameOk && mobileOk && ageOk && panOk && pinServed && villageOk)) return;
    if (edit) {
      // Only what changed; locked fields are never sent.
      const changed = Object.fromEntries(
        (Object.keys(values) as (keyof typeof values)[])
          .filter(k => values[k] !== (source![k] ?? ''))
          .map(k => [k, values[k]]),
      ) as Partial<CustomerFormBody>;
      if (scheme && scheme !== savedScheme) changed.productId = schemeId(scheme);
      dispatch(onboardingRequests.updateCustomer(changed, {
        onSuccess: () => {
          allowLeave();
          toast.show('Customer details saved');
          navigation.goBack();
        },
        onError: onError(changed),
      }));
      return;
    }
    dispatch(onboardingRequests.createCustomer({ ...values, name: name.trim(), village: village.trim(), pan: (rules.shown('pan') && pan) || undefined, productId: schemeId(scheme) }, {
      onSuccess: res => {
        allowLeave();
        if (res.resumed) toast.show(`${res.customer.name} was already started · continuing her file`, { tone: 'info' });
        openNext(res);
      },
      onError: onError(values),
    }));
  };

  const ageNote = useMemo(() => (age === null ? null : ageOk
    ? `Age ${age} · policy ${limits.min}–${limits.max}`
    : `Age ${age} · only customers aged ${limits.min}–${limits.max} can be onboarded`), [age, ageOk, limits.min, limits.max]);

  return (
    <ScreenLayout
      title={edit ? 'Edit customer' : 'New customer'}
      subtitle={edit ? `${source!.name} · ${source!.customerNo}` : 'Step 1 of 10 · saved on LoanSetu'}
      closeIcon
      banner={<OnboardingSteps current={0} />}
      footer={
        <ActionBar
          next={edit ? undefined : 'Consent & mobile OTP next · Aadhaar after it'}
          hint={formError ? <SaveError error={formError} onClose={dismiss} /> : blank ?? 'Needs internet'}
          actions={[{ label: edit ? 'Save changes' : 'Save & continue', disabled: !!blank || !pinServed, loading: saving, onPress: save }]}
        />
      }>
      <SectionCard title="Identity" icon="idcard" meta="* required" bodyStyle={formBody}>
        <AppTextInput
          title="Full name"
          maxLength={200}
          required
          placeholder="As on Aadhaar"
          locked={locks?.nameAndDob}
          value={name}
          onChangeText={setName}
          autoCapitalize="words"
          helperText="As printed on the Aadhaar card"
          isError={!!serverField('name') || (tried && !nameOk)}
          errorMessage={serverField('name') || 'Enter the full name as printed on the Aadhaar card'}
        />
        <MaskedInput
          title="Mobile"
          required
          placeholder="10 digits"
          prefix="+91"
          keyboardType="number-pad"
          maxLength={10}
          locked={locks?.mobile}
          value={mobile}
          onChangeText={t => setMobile(t.replace(/\D/g, ''))}
          mask={v => (MOBILE_RE.test(v) ? maskMobile(v) : v)}
          verified={mobileOk}
          helperText="Consent OTP goes here next"
          isError={!!mobileError}
          errorMessage={mobileError}
        />
        <FormRow>
          <FormField label="Gender" required pullUp error={serverField('gender')}>
            <AppDropdown value={gender} options={genders} onSelect={setGender} sheetTitle="Gender" placeholder="Select" />
          </FormField>
          <FormField label="Date of birth" required pullUp>
            <AppDatePicker
              value={dob}
              onChange={setDob}
              maxDate={new Date()}
              disabled={locks?.nameAndDob}
              isError={!!serverField('dob') || (tried && !dob)}
              errorMessage={serverField('dob') || 'Select the date of birth'}
            />
          </FormField>
        </FormRow>
        {ageNote ? <FieldNote ok={ageOk} text={ageNote} /> : null}
        {rules.shown('pan') ? (
          <AppTextInput
            title="PAN"
            {...rules.label('pan')}
            placeholder="Checked in the background"
            autoCapitalize="characters"
            maxLength={10}
            value={pan}
            // The PAN locks with the credit check.
            locked={locks?.ids}
            onChangeText={t => setPan(t.toUpperCase().replace(/[^A-Z0-9]/g, ''))}
            isError={!!serverField('pan') || (pan.length === 10 && !panOk) || (tried && !panOk)}
            errorMessage={serverField('pan') || 'PAN has 5 letters, 4 digits and 1 letter, like ABCDE1234F'}
          />
        ) : null}
        <SchemeField value={scheme} onChange={setScheme} error={serverField('productId')} decided={!!savedScheme} />
      </SectionCard>

      <SectionCard title="Village" icon="mapPin" bodyStyle={formBody}>
        <FormRow>
          <AppTextInput
            title="PIN code"
            required
            placeholder="6 digits"
            keyboardType="number-pad"
            maxLength={6}
            value={pin}
            // After Aadhaar the PIN and village change on the Address screen (PATCH answers FIELD_NOT_EDITABLE).
            locked={locks?.nameAndDob}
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
            locked={locks?.nameAndDob}
            onChangeText={setVillage}
            autoCapitalize="words"
            isError={!!serverField('village') || (tried && !villageOk)}
            errorMessage={serverField('village') || 'Enter the village or town'}
          />
        </FormRow>
        {pinServed ? <FieldNote ok text={pinChecked!.message} /> : null}
        {locks?.nameAndDob ? <FieldNote ok text="Aadhaar is verified: change the PIN and village on the Address screen." /> : null}
      </SectionCard>
    </ScreenLayout>
  );
};

/**
 * NEW_CUSTOMER. A new customer starts with the Aadhaar (89, 90, then 5). The form typed by hand is for no internet, or when no
 * Aadhaar OTP can come (route param `byHand`, or the link on the Aadhaar screen), and for the pen icon (`edit`).
 */
const NewCustomerScreen = () => {
  const route = useRoute<any>();
  const [byHand, setByHand] = useState(!!route.params?.byHand);
  return route.params?.edit || byHand ? <CustomerForm /> : <ByAadhaar onByHand={() => setByHand(true)} />;
};

export default NewCustomerScreen;
