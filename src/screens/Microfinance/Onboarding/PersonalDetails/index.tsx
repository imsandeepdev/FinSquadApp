import React, { useState } from 'react';
import { useNavigation } from '@react-navigation/native';
import {
  ActionBar, AppDropdown, AppText, AppTextInput, ChipGroup, ScreenLayout, SectionCard, StatusChip, Stepper,
} from '../../../../components';
import { MFI_ROUTES } from '../../../../utils/const';
import { useDiscardGuard } from '../../../../utils/hooks/useDiscardGuard';
import { maskMobile } from '../../../../utils/format';
import { CUSTOMER, GENDERS, MOBILE_RE, NAME_RE, stepSubtitle } from '../const';
import FormField, { FormRow, formBody } from '../FormField';
import { missingHint, useDirty } from '../hooks';
import { DEFAULTS, EDUCATION, HOUSEHOLD_MAX, MARITAL, OCCUPATIONS, RELATIONS } from './const';
import { styles } from './styles';

const PersonalDetailsScreen = () => {
  const navigation = useNavigation<any>();

  // Pre-filled with the demo customer; name and DOB are locked from Aadhaar.
  const [gender, setGender] = useState(DEFAULTS.gender);
  const [marital, setMarital] = useState(DEFAULTS.marital);
  const [relation, setRelation] = useState(DEFAULTS.relation);
  const [relativeName, setRelativeName] = useState(DEFAULTS.relativeName);
  const [mother, setMother] = useState(DEFAULTS.mother);
  const [education, setEducation] = useState(DEFAULTS.education);
  const [occupation, setOccupation] = useState(DEFAULTS.occupation);
  const [alternate, setAlternate] = useState('');
  const [household, setHousehold] = useState(DEFAULTS.household);
  const [earning, setEarning] = useState(DEFAULTS.earning);
  const [tried, setTried] = useState(false);
  const { allowLeave } = useDiscardGuard(
    useDirty({ gender, marital, relation, relativeName, mother, education, occupation, alternate, household, earning }),
  );

  const relativeOk = NAME_RE.test(relativeName.trim());
  const motherOk = NAME_RE.test(mother.trim());
  const alternateOk = !alternate || (MOBILE_RE.test(alternate) && alternate !== CUSTOMER.mobile);
  const alternateError = alternate === CUSTOMER.mobile
    ? 'The alternate number must be different from the OTP mobile'
    : 'Enter all 10 digits, starting with 6, 7, 8 or 9';

  const blank = missingHint([[`${relation} name`, relativeName], ['Mother’s name', mother]]);

  const save = () => {
    setTried(true);
    if (relativeOk && motherOk && alternateOk) {
      allowLeave();
      navigation.navigate(MFI_ROUTES.ADDRESS);
    }
  };

  return (
    <ScreenLayout
      title="Personal & household"
      subtitle={stepSubtitle(CUSTOMER.name)}
      footer={
        <ActionBar
          next="Address"
          hint={blank ?? 'Saved on this phone · syncs later'}
          actions={[{ label: 'Save & continue', disabled: !!blank, onPress: save }]}
        />
      }>
      <SectionCard
        title="Personal"
        icon="user"
        bodyStyle={formBody}
        meta={<StatusChip label="From Aadhaar" icon="shieldCheck" keepCase />}>
        <FormRow>
          <AppTextInput title="Name (Aadhaar)" locked value={CUSTOMER.name} />
          <AppTextInput title={`DOB · age ${CUSTOMER.age}`} locked value={CUSTOMER.dobLabel} />
        </FormRow>
        <FormRow>
          <FormField label="Gender" required pullUp>
            <AppDropdown value={gender} options={GENDERS} onSelect={setGender} sheetTitle="Gender" />
          </FormField>
          <FormField label="Marital status" required pullUp>
            <AppDropdown value={marital} options={MARITAL} onSelect={setMarital} sheetTitle="Marital status" />
          </FormField>
        </FormRow>
        <FormField label="Husband or father" required>
          <ChipGroup compact options={RELATIONS} value={relation} onChange={setRelation} />
        </FormField>
        <FormRow>
          <AppTextInput
            title={`${relation} name`}
            required
            value={relativeName}
            onChangeText={setRelativeName}
            autoCapitalize="words"
            isError={tried && !relativeOk}
            errorMessage={`Enter the ${relation.toLowerCase()}'s name`}
          />
          <AppTextInput
            title="Mother’s name"
            required
            value={mother}
            onChangeText={setMother}
            autoCapitalize="words"
            isError={tried && !motherOk}
            errorMessage="Enter the mother’s name"
          />
        </FormRow>
        <FormRow>
          <FormField label="Education" required pullUp>
            <AppDropdown value={education} options={EDUCATION} onSelect={setEducation} sheetTitle="Education" />
          </FormField>
          <FormField label="Occupation" required pullUp>
            <AppDropdown value={occupation} options={OCCUPATIONS} onSelect={setOccupation} sheetTitle="Occupation" />
          </FormField>
        </FormRow>
      </SectionCard>

      <SectionCard title="Contact & household" icon="home2" bodyStyle={formBody}>
        <FormRow>
          <AppTextInput title="Mobile · OTP ✓" locked value={maskMobile(CUSTOMER.mobile)} />
          <AppTextInput
            title="Alternate mobile"
            optional
            placeholder="10 digits"
            keyboardType="number-pad"
            maxLength={10}
            value={alternate}
            onChangeText={t => setAlternate(t.replace(/\D/g, ''))}
            isError={!alternateOk && (tried || alternate.length === 10)}
            errorMessage={alternateError}
          />
        </FormRow>
        <FormRow>
          <FormField label="Household members" required>
            <Stepper
              value={household}
              min={1}
              max={HOUSEHOLD_MAX}
              onChange={v => {
                setHousehold(v);
                setEarning(e => Math.min(e, v));
              }}
            />
          </FormField>
          <FormField label="Earning members" required>
            <Stepper value={earning} min={1} max={household} onChange={setEarning} />
          </FormField>
        </FormRow>
        <AppText variant="xs" tone="muted" style={styles.hint}>Household = husband, wife and unmarried children</AppText>
      </SectionCard>
    </ScreenLayout>
  );
};

export default PersonalDetailsScreen;
