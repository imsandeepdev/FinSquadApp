import React, { useEffect, useState } from 'react';
import { View } from 'react-native';
import { ActionBar, AppDropdown, AppTextInput, ChipGroup, ScreenLayout, SectionCard, StatusChip, Toggle } from '../../../../components';
import { useDiscardGuard } from '../../../../utils/hooks/useDiscardGuard';
import { fieldError, hasCode } from '../../../../reduxSaga/Helper/common/apiHelper';
import { fieldRules, visibleBody } from '../../../../reduxSaga/Helper/common/fieldHelper';
import { isFullPincode, toDropdownOptions } from '../../../../reduxSaga/Helper/master/masterHelper';
import { pinProblem } from '../../../../reduxSaga/Helper/onboarding/onboardingHelper';
import { masterRequests } from '../../../../reduxSaga/Slice/master/masterSlice';
import { onboardingRequests } from '../../../../reduxSaga/Slice/onboarding/onboardingSlice';
import { useAppSelector } from '../../../../reduxSaga/Store';
import { ApiError } from '../../../../reduxSaga/TypeRequest/common/apiTypes';
import { AddressBody } from '../../../../reduxSaga/TypeRequest/onboarding';
import { PIN_RE, stepSubtitle } from '../const';
import FileGate from '../FileGate';
import { useApiError, useOnboarding, useOpenNext } from '../useOnboarding';
import FormField, { FormRow, formBody } from '../FormField';
import { missingHint, useDirty } from '../hooks';
import { useFormDraft } from '../../useFormDraft';
import { RESIDENCE, STATES } from './const';
import { styles } from './styles';

/**
 * ADDRESS (API 13). Pre-filled from the file's address, which the server fills from Aadhaar.
 * Post office, years and residence follow the file's `fields` (admin panel).
 */
const AddressScreen = () => {
  const onApiError = useApiError();
  const openNext = useOpenNext();
  const { dispatch, file, call } = useOnboarding();
  const lookups = useAppSelector(s => s.master.lookups);
  const pincode = useAppSelector(s => s.master.pincode);
  const pinCall = useAppSelector(s => s.master.status.checkPincode);
  const a = file?.address;
  const rules = fieldRules(file?.fields);

  const [house, setHouse] = useState(a?.house ?? '');
  const [village, setVillage] = useState(a?.village ?? file?.customer.village ?? '');
  const [postOffice, setPostOffice] = useState(a?.postOffice ?? '');
  const [pin, setPin] = useState(a?.pin ?? file?.customer.pin ?? '');
  const [state, setState] = useState(a?.state ?? '');
  const [years, setYears] = useState(a?.years != null ? String(a.years) : '');
  const [residence, setResidence] = useState(a?.residence ?? '');
  const [sameAsCurrent, setSameAsCurrent] = useState(a?.sameAsCurrent ?? true);
  const [permanent, setPermanent] = useState(a?.permanent ?? '');
  const [tried, setTried] = useState(false);
  const [serverError, setServerError] = useState<ApiError | null>(null);
  const values = { house, village, postOffice, pin, state, years, residence, sameAsCurrent, permanent };
  const dirty = useDirty(values);
  const { allowLeave } = useDiscardGuard(dirty);
  useFormDraft(file ? `address.${file.customer.id}` : null, values, dirty, d => {
    setHouse(d.house);
    setVillage(d.village);
    setPostOffice(d.postOffice);
    setPin(d.pin);
    setState(d.state);
    setYears(d.years);
    setResidence(d.residence);
    setSameAsCurrent(d.sameAsCurrent);
    setPermanent(d.permanent);
  });

  // API 4 when the PIN changes to another full PIN; the file's own PIN needs no check.
  useEffect(() => {
    if (isFullPincode(pin) && pin !== a?.pin) dispatch(masterRequests.checkPincode(pin));
  }, [pin, a?.pin, dispatch]);

  if (!file) return <FileGate title="Address" />;

  const states = lookups?.states.length ? toDropdownOptions(lookups.states) : STATES;
  const residences = lookups?.residence.length ? toDropdownOptions(lookups.residence) : RESIDENCE;
  const serverField = (f: keyof AddressBody) => fieldError(serverError, f) || '';
  const pinChecked = pincode?.pincode === pin ? pincode : null;
  const pinServed = pin === a?.pin || (!!pinChecked && !pinProblem(pinChecked));
  const district = pin === a?.pin ? a?.district ?? '' : pinChecked?.district ?? '';
  const pinError = serverField('pin') || (
    !PIN_RE.test(pin) ? (tried ? 'Enter the 6-digit PIN code' : '')
      : pinServed || pinCall?.loading ? ''
        : hasCode(pinCall?.error, 'PINCODE_UNKNOWN') ? pinCall!.error!.message
          : pinProblem(pinChecked) ?? pinChecked?.message ?? '');
  const ok = {
    house: house.trim().length > 1,
    village: village.trim().length > 1,
    postOffice: !rules.needed('postOffice') || postOffice.trim().length > 1,
    years: !rules.needed('years') || /^\d{1,2}$/.test(years),
    permanent: sameAsCurrent || permanent.trim().length > 5,
  };

  const need = (key: string, value: string) => (rules.needed(key) ? value : 'not needed');
  const blank = missingHint([
    ['State', state],
    ['Residence', need('residence', residence)],
    ['House no.', house],
    ['Village', village],
    ['Post office', need('postOffice', postOffice)],
    ['PIN code', pin],
    ['Years at address', need('years', years)],
    ['Permanent address', sameAsCurrent ? 'same' : permanent],
  ]);

  const save = () => {
    setTried(true);
    setServerError(null);
    if (!(Object.values(ok).every(Boolean) && pinServed)) return;
    dispatch(onboardingRequests.saveAddress(
      {
        house: house.trim(), village: village.trim(), pin, state, sameAsCurrent, permanent: sameAsCurrent ? null : permanent.trim(),
        ...visibleBody({ postOffice: postOffice.trim(), years: years ? Number(years) : undefined, residence }, rules),
      },
      {
        onSuccess: next => {
          allowLeave();
          openNext(next);
        },
        onError: e => {
          setServerError(e);
          onApiError(e);
        },
      },
    ));
  };

  return (
    <ScreenLayout
      title="Address"
      subtitle={stepSubtitle(file.customer.name)}
      footer={
        <ActionBar
          next="Other KYC & documents"
          hint={blank}
          actions={[{ label: 'Save & continue', disabled: !!blank || !pinServed, loading: call('saveAddress').loading, onPress: save }]}
        />
      }>
      <SectionCard
        title="Current address"
        icon="home2"
        bodyStyle={formBody}
        meta={a?.fromAadhaar ? <StatusChip label="From Aadhaar" icon="shieldCheck" keepCase /> : undefined}>
        <AppTextInput
          title="House no. / ward"
          maxLength={300}
          required
          value={house}
          onChangeText={setHouse}
          isError={!!serverField('house') || (tried && !ok.house)}
          errorMessage={serverField('house') || 'Enter the house number or ward'}
        />
        <FormRow>
          <AppTextInput
            title="Village / town"
            maxLength={300}
            required
            value={village}
            onChangeText={setVillage}
            autoCapitalize="words"
            isError={!!serverField('village') || (tried && !ok.village)}
            errorMessage={serverField('village') || 'Enter the village or town'}
          />
          {rules.shown('postOffice') ? (
            <AppTextInput
              title="Post office"
              maxLength={300}
              {...rules.label('postOffice')}
              value={postOffice}
              onChangeText={setPostOffice}
              autoCapitalize="words"
              isError={!!serverField('postOffice') || (tried && !ok.postOffice)}
              errorMessage={serverField('postOffice') || 'Enter the post office'}
            />
          ) : null}
        </FormRow>
        <FormRow>
          <AppTextInput title="District" required locked placeholder="From PIN" value={district} />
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
        </FormRow>
        <FormRow>
          <FormField label="State" required pullUp error={serverField('state')}>
            <AppDropdown value={state} options={states} onSelect={setState} sheetTitle="State" placeholder="Select" />
          </FormField>
          {rules.shown('years') ? (
            <AppTextInput
              title="Years at address"
              {...rules.label('years')}
              placeholder="Years"
              keyboardType="number-pad"
              maxLength={2}
              suffix="years"
              value={years}
              onChangeText={t => setYears(t.replace(/\D/g, ''))}
              isError={!!serverField('years') || (tried && !ok.years)}
              errorMessage={serverField('years') || 'Enter the number of years'}
            />
          ) : null}
        </FormRow>
        {rules.shown('residence') ? (
          <FormField label="Residence" {...rules.label('residence')} error={serverField('residence')}>
            <ChipGroup options={residences} value={residence} onChange={setResidence} />
          </FormField>
        ) : null}
      </SectionCard>

      <View style={styles.permanent}>
        <Toggle label="Permanent address same as current" value={sameAsCurrent} onValueChange={setSameAsCurrent} />
      </View>
      {!sameAsCurrent ? (
        <SectionCard title="Permanent address" icon="mapPin" bodyStyle={formBody}>
          <AppTextInput
            title="Full address"
            required
            multiline
            maxLength={300}
            value={permanent}
            onChangeText={setPermanent}
            isError={!!serverField('permanent') || (tried && !ok.permanent)}
            errorMessage={serverField('permanent') || 'Enter the permanent address'}
          />
        </SectionCard>
      ) : null}
    </ScreenLayout>
  );
};

export default AddressScreen;
