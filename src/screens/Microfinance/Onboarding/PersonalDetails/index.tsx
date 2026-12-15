import React, { useState } from 'react';
import { useNavigation } from '@react-navigation/native';
import {
  ActionBar, AppDropdown, AppText, AppTextInput, ChipGroup, ScreenLayout, SectionCard, StatusChip, Stepper,
} from '../../../../components';
import { useDiscardGuard } from '../../../../utils/hooks/useDiscardGuard';
import { maskMobile } from '../../../../utils/format';
import { fieldError } from '../../../../reduxSaga/Helper/apiHelper';
import { toDropdownOptions } from '../../../../reduxSaga/Helper/masterHelper';
import { nextRoute } from '../../../../reduxSaga/Helper/onboardingHelper';
import { onboardingRequests } from '../../../../reduxSaga/Slice/onboardingSlice';
import { useAppSelector } from '../../../../reduxSaga/Store';
import { ApiError } from '../../../../reduxSaga/TypeRequest';
import { PersonalBody } from '../../../../reduxSaga/TypeRequest/onboardingTypes';
import { GENDERS, MOBILE_RE, NAME_RE, stepSubtitle } from '../const';
import FileGate from '../FileGate';
import { useApiError, useOnboarding } from '../useOnboarding';
import FormField, { FormRow, formBody } from '../FormField';
import { missingHint, useDirty } from '../hooks';
import { EDUCATION, HOUSEHOLD_MAX, MARITAL, OCCUPATIONS, RELATIONS } from './const';
import { styles } from './styles';

/** PERSONAL_DETAILS (API 12). Pre-filled from the file when saved before; name and DOB are locked from Aadhaar. */
const PersonalDetailsScreen = () => {
  const navigation = useNavigation<any>();
  const onApiError = useApiError();
  const { dispatch, file, call } = useOnboarding();
  const lookups = useAppSelector(s => s.master.lookups);
  const saved = file?.personal;

  const [gender, setGender] = useState(saved?.gender ?? file?.customer.gender ?? '');
  const [marital, setMarital] = useState(saved?.marital ?? '');
  const [relation, setRelation] = useState(saved?.relation ?? 'Husband');
  const [relativeName, setRelativeName] = useState(saved?.relativeName ?? '');
  const [mother, setMother] = useState(saved?.mother ?? '');
  const [education, setEducation] = useState(saved?.education ?? '');
  const [occupation, setOccupation] = useState(saved?.occupation ?? '');
  const [alternate, setAlternate] = useState(saved?.alternate ?? '');
  const [household, setHousehold] = useState(saved?.household ?? 1);
  const [earning, setEarning] = useState(saved?.earning ?? 1);
  const [tried, setTried] = useState(false);
  const [serverError, setServerError] = useState<ApiError | null>(null);
  const { allowLeave } = useDiscardGuard(
    useDirty({ gender, marital, relation, relativeName, mother, education, occupation, alternate, household, earning }),
  );

  if (!file) return <FileGate title="Personal & household" />;
  const { customer } = file;

  // Lists from the lookups (API 3); the built-in lists only until they arrive.
  const genders = lookups?.gender.length ? toDropdownOptions(lookups.gender) : GENDERS;
  const maritals = lookups?.marital.length ? toDropdownOptions(lookups.marital) : MARITAL;
  const educations = lookups?.education.length ? toDropdownOptions(lookups.education) : EDUCATION;
  const occupations = lookups?.occupation.length ? toDropdownOptions(lookups.occupation) : OCCUPATIONS;
  const relations = lookups?.relation.length ? toDropdownOptions(lookups.relation) : RELATIONS;
  const householdMax = lookups?.limits.householdMax ?? HOUSEHOLD_MAX;
  const serverField = (f: keyof PersonalBody) => fieldError(serverError, f) || '';

  const relativeOk = NAME_RE.test(relativeName.trim());
  const motherOk = NAME_RE.test(mother.trim());
  const alternateOk = !alternate || (MOBILE_RE.test(alternate) && alternate !== customer.mobile);
  const alternateError = serverField('alternate') || (alternate === customer.mobile
    ? 'The alternate number must be different from the OTP mobile'
    : 'Enter all 10 digits, starting with 6, 7, 8 or 9');

  const blank = missingHint([
    ['Gender', gender], ['Marital status', marital], [`${relation} name`, relativeName], ['Mother’s name', mother],
    ['Education', education], ['Occupation', occupation],
  ]);

  const save = () => {
    setTried(true);
    setServerError(null);
    if (!(relativeOk && motherOk && alternateOk)) return;
    dispatch(onboardingRequests.savePersonal(
      { gender, marital, relation, relativeName: relativeName.trim(), mother: mother.trim(), education, occupation, alternate, household, earning },
      {
        onSuccess: next => {
          allowLeave();
          navigation.replace(nextRoute(next));
        },
        onError: e => (e.code === 'VALIDATION' && e.fields ? setServerError(e) : onApiError(e)),
      },
    ));
  };

  return (
    <ScreenLayout
      title="Personal & household"
      subtitle={stepSubtitle(customer.name)}
      footer={
        <ActionBar
          next="Address"
          hint={blank ?? 'Needs internet'}
          actions={[{ label: 'Save & continue', disabled: !!blank, loading: call('savePersonal').loading, onPress: save }]}
        />
      }>
      <SectionCard
        title="Personal"
        icon="user"
        bodyStyle={formBody}
        meta={<StatusChip label="From Aadhaar" icon="shieldCheck" keepCase />}>
        <FormRow>
          <AppTextInput title="Name (Aadhaar)" locked value={file.aadhaar?.name ?? customer.name} />
          <AppTextInput title={`DOB · age ${customer.age}`} locked value={customer.dobLabel} />
        </FormRow>
        <FormRow>
          <FormField label="Gender" required pullUp>
            <AppDropdown value={gender} options={genders} onSelect={setGender} sheetTitle="Gender" placeholder="Select" />
          </FormField>
          <FormField label="Marital status" required pullUp>
            <AppDropdown value={marital} options={maritals} onSelect={setMarital} sheetTitle="Marital status" placeholder="Select" />
          </FormField>
        </FormRow>
        <FormField label="Husband or father" required>
          <ChipGroup compact options={relations} value={relation} onChange={setRelation} />
        </FormField>
        <FormRow>
          <AppTextInput
            title={`${relation} name`}
            required
            value={relativeName}
            onChangeText={setRelativeName}
            autoCapitalize="words"
            isError={!!serverField('relativeName') || (tried && !relativeOk)}
            errorMessage={serverField('relativeName') || `Enter the ${relation.toLowerCase()}'s name`}
          />
          <AppTextInput
            title="Mother’s name"
            required
            value={mother}
            onChangeText={setMother}
            autoCapitalize="words"
            isError={!!serverField('mother') || (tried && !motherOk)}
            errorMessage={serverField('mother') || 'Enter the mother’s name'}
          />
        </FormRow>
        <FormRow>
          <FormField label="Education" required pullUp>
            <AppDropdown value={education} options={educations} onSelect={setEducation} sheetTitle="Education" placeholder="Select" />
          </FormField>
          <FormField label="Occupation" required pullUp>
            <AppDropdown value={occupation} options={occupations} onSelect={setOccupation} sheetTitle="Occupation" placeholder="Select" />
          </FormField>
        </FormRow>
      </SectionCard>

      <SectionCard title="Contact & household" icon="home2" bodyStyle={formBody}>
        <FormRow>
          <AppTextInput title="Mobile · OTP ✓" locked value={maskMobile(customer.mobile)} />
          <AppTextInput
            title="Alternate mobile"
            optional
            placeholder="10 digits"
            keyboardType="number-pad"
            maxLength={10}
            value={alternate}
            onChangeText={t => setAlternate(t.replace(/\D/g, ''))}
            isError={!!serverField('alternate') || (!alternateOk && (tried || alternate.length === 10))}
            errorMessage={alternateError}
          />
        </FormRow>
        <FormRow>
          <FormField label="Household members" required>
            <Stepper
              value={household}
              min={1}
              max={householdMax}
              onChange={v => {
                setHousehold(v);
                setEarning(e => Math.min(e, v));
              }}
            />
          </FormField>
          <FormField label="Earning members" required>
            <Stepper value={earning} min={1} max={household} onChange={setEarning} />
            {serverField('earning') ? <AppText variant="xs" tone="danger">{serverField('earning')}</AppText> : null}
          </FormField>
        </FormRow>
        <AppText variant="xs" tone="muted" style={styles.hint}>Household = husband, wife and unmarried children</AppText>
      </SectionCard>
    </ScreenLayout>
  );
};

export default PersonalDetailsScreen;
