import React, { useState } from 'react';
import { View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { ActionBar, AppDropdown, AppTextInput, ChipGroup, ScreenLayout, SectionCard, StatusChip, Toggle } from '../../../../components';
import { MFI_ROUTES } from '../../../../utils/const';
import { useDiscardGuard } from '../../../../utils/hooks/useDiscardGuard';
import { CUSTOMER, PIN_RE, SERVICEABLE_PINS, stepSubtitle } from '../const';
import FormField, { FormRow, formBody } from '../FormField';
import { missingHint, useDirty } from '../hooks';
import { DEFAULTS, RESIDENCE, STATES } from './const';
import { styles } from './styles';

const AddressScreen = () => {
  const navigation = useNavigation<any>();

  const [house, setHouse] = useState(DEFAULTS.house);
  const [village, setVillage] = useState(DEFAULTS.village);
  const [postOffice, setPostOffice] = useState(DEFAULTS.postOffice);
  const [pin, setPin] = useState(CUSTOMER.pin);
  const [state, setState] = useState(DEFAULTS.state);
  const [years, setYears] = useState(DEFAULTS.years);
  const [residence, setResidence] = useState(DEFAULTS.residence);
  const [sameAsCurrent, setSameAsCurrent] = useState(true);
  const [permanent, setPermanent] = useState('');
  const [tried, setTried] = useState(false);
  const { allowLeave } = useDiscardGuard(
    useDirty({ house, village, postOffice, pin, state, years, residence, sameAsCurrent, permanent }),
  );

  const pinServed = pin in SERVICEABLE_PINS;
  const pinError = pinServed ? '' : PIN_RE.test(pin)
    ? 'Lucknow Branch does not serve this PIN code'
    : tried ? 'Enter the 6-digit PIN code' : '';
  const ok = {
    house: house.trim().length > 1,
    village: village.trim().length > 1,
    postOffice: postOffice.trim().length > 1,
    years: /^\d{1,2}$/.test(years),
    permanent: sameAsCurrent || permanent.trim().length > 5,
  };

  const blank = missingHint([
    ['House no.', house],
    ['Village', village],
    ['Post office', postOffice],
    ['PIN code', pin],
    ['Years at address', years],
    ['Permanent address', sameAsCurrent ? 'same' : permanent],
  ]);

  const save = () => {
    setTried(true);
    if (Object.values(ok).every(Boolean) && pinServed) {
      allowLeave();
      navigation.navigate(MFI_ROUTES.OTHER_KYC);
    }
  };

  return (
    <ScreenLayout
      title="Address"
      subtitle={stepSubtitle(CUSTOMER.name)}
      footer={
        <ActionBar
          next="Other KYC & documents"
          hint={blank}
          actions={[{ label: 'Save & continue', disabled: !!blank, onPress: save }]}
        />
      }>
      <SectionCard
        title="Current address"
        icon="home2"
        bodyStyle={formBody}
        meta={<StatusChip label="From Aadhaar" icon="shieldCheck" keepCase />}>
        <AppTextInput
          title="House no. / ward"
          required
          value={house}
          onChangeText={setHouse}
          isError={tried && !ok.house}
          errorMessage="Enter the house number or ward"
        />
        <FormRow>
          <AppTextInput
            title="Village / town"
            required
            value={village}
            onChangeText={setVillage}
            autoCapitalize="words"
            isError={tried && !ok.village}
            errorMessage="Enter the village or town"
          />
          <AppTextInput
            title="Post office"
            required
            value={postOffice}
            onChangeText={setPostOffice}
            autoCapitalize="words"
            isError={tried && !ok.postOffice}
            errorMessage="Enter the post office"
          />
        </FormRow>
        <FormRow>
          <AppTextInput title="District" required locked placeholder="From PIN" value={SERVICEABLE_PINS[pin] ?? ''} />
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
          <FormField label="State" required pullUp>
            <AppDropdown value={state} options={STATES} onSelect={setState} sheetTitle="State" />
          </FormField>
          <AppTextInput
            title="Years at address"
            required
            keyboardType="number-pad"
            maxLength={2}
            suffix="years"
            value={years}
            onChangeText={t => setYears(t.replace(/\D/g, ''))}
            isError={tried && !ok.years}
            errorMessage="Enter the number of years"
          />
        </FormRow>
        <FormField label="Residence">
          <ChipGroup options={RESIDENCE} value={residence} onChange={setResidence} />
        </FormField>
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
            value={permanent}
            onChangeText={setPermanent}
            isError={tried && !ok.permanent}
            errorMessage="Enter the permanent address"
          />
        </SectionCard>
      ) : null}
    </ScreenLayout>
  );
};

export default AddressScreen;
