import React, { useState } from 'react';
import {
  ActionBar, AppDropdown, AppText, AppTextInput, ChipGroup, ScreenLayout, SectionCard, StatusChip, Stepper,
} from '../../../../common/components';
import { useDiscardGuard } from '../../../../common/utils/hooks/useDiscardGuard';
import { maskMobile } from '../../../../common/utils/format';
import { fieldRules, visibleBody } from '../../../../reduxSaga/Helper/common/fieldHelper';
import { toDropdownOptions } from '../../../../reduxSaga/Helper/master/masterHelper';
import { onboardingRequests } from '../../../../reduxSaga/Slice/onboarding/onboardingSlice';
import { useAppSelector } from '../../../../reduxSaga/Store';
import { GENDERS, MOBILE_RE, NAME_RE, stepSubtitle } from '../const';
import FileGate from '../FileGate';
import SaveError from '../SaveError';
import { useOnboarding, useOpenNext, useSaveErrors, useBaseVersion } from '../useOnboarding';
import FormField, { FormRow, formBody } from '../FormField';
import { missingHint, useDirty } from '../hooks';
import { useFormDraft } from '../../useFormDraft';
import { EDUCATION, HOUSEHOLD_MAX, MARITAL, OCCUPATIONS, RELATIONS } from './const';
import { styles } from './styles';

/**
 * PERSONAL_DETAILS (API 12). Pre-filled from the file when saved before; name and DOB are locked from Aadhaar.
 * Which fields show, and which are required, comes from the file's `fields` (admin panel).
 */
const PersonalDetailsScreen = () => {
  const openNext = useOpenNext();
  const { dispatch, file, call } = useOnboarding();
  useBaseVersion(file, 'personal');
  const lookups = useAppSelector(s => s.master.lookups);
  const saved = file?.personal;
  const rules = fieldRules(file?.fields);
  // An optional count starts at 0 = not told, and is then left out.
  const least = (key: 'household' | 'earning') => (rules.needed(key) ? 1 : 0);

  const [gender, setGender] = useState(saved?.gender ?? file?.customer.gender ?? '');
  const [marital, setMarital] = useState(saved?.marital ?? '');
  // Whom the Aadhaar names (W/O, D/O): filled in, and marked "From Aadhaar" until the agent changes it.
  const careOf = file?.aadhaar?.careOf;
  const [relation, setRelation] = useState(saved?.relation ?? careOf?.relation ?? 'Husband');
  const [relativeName, setRelativeName] = useState(saved?.relativeName ?? careOf?.name ?? '');
  const [mother, setMother] = useState(saved?.mother ?? '');
  const [education, setEducation] = useState(saved?.education ?? '');
  const [occupation, setOccupation] = useState(saved?.occupation ?? '');
  const [alternate, setAlternate] = useState(saved?.alternate ?? '');
  const [household, setHousehold] = useState(saved?.household ?? least('household'));
  const [earning, setEarning] = useState(saved?.earning ?? least('earning'));
  const [tried, setTried] = useState(false);
  const values = { gender, marital, relation, relativeName, mother, education, occupation, alternate, household, earning };
  const { fieldError: serverField, formError, clearErrors, dismiss, onError } = useSaveErrors(values);
  const dirty = useDirty(values);
  const { allowLeave } = useDiscardGuard(dirty);
  useFormDraft(file ? `personal.${file.customer.id}` : null, values, dirty, d => {
    setGender(d.gender);
    setMarital(d.marital);
    setRelation(d.relation);
    setRelativeName(d.relativeName);
    setMother(d.mother);
    setEducation(d.education);
    setOccupation(d.occupation);
    setAlternate(d.alternate);
    setHousehold(d.household);
    setEarning(d.earning);
  });

  if (!file) return <FileGate title="Personal details" />;
  const { customer } = file;

  // Lists from the lookups (API 3); the built-in lists only until they arrive.
  const genders = lookups?.gender.length ? toDropdownOptions(lookups.gender) : GENDERS;
  const maritals = lookups?.marital.length ? toDropdownOptions(lookups.marital) : MARITAL;
  const educations = lookups?.education.length ? toDropdownOptions(lookups.education) : EDUCATION;
  const occupations = lookups?.occupation.length ? toDropdownOptions(lookups.occupation) : OCCUPATIONS;
  const relations = lookups?.relation.length ? toDropdownOptions(lookups.relation) : RELATIONS;
  const householdMax = lookups?.limits.householdMax ?? HOUSEHOLD_MAX;

  // `relation` (husband or father) may be optional or hidden: then the name is not asked for either.
  const relativeOk = !rules.shown('relation') || (!relativeName.trim() && !rules.needed('relation')) || NAME_RE.test(relativeName.trim());
  const motherOk = !rules.shown('mother') || (!mother.trim() && !rules.needed('mother')) || NAME_RE.test(mother.trim());
  const alternateOk = !rules.shown('alternate') || !alternate || (MOBILE_RE.test(alternate) && alternate !== customer.mobile);
  const alternateError = serverField('alternate') || (alternate === customer.mobile
    ? 'The alternate number must be different from the OTP mobile'
    : 'Enter all 10 digits, starting with 6, 7, 8 or 9');

  const need = (key: string, value: string) => (rules.needed(key) ? value : 'not needed');
  const blank = missingHint([
    ['Gender', gender], ['Marital status', need('marital', marital)], [`${relation} name`, need('relation', relativeName)], ['Mother’s name', need('mother', mother)],
    ['Education', need('education', education)], ['Occupation', need('occupation', occupation)], ['Alternate mobile', need('alternate', alternate)],
  ]);

  const save = () => {
    setTried(true);
    clearErrors();
    if (!(relativeOk && motherOk && alternateOk)) return;
    dispatch(onboardingRequests.savePersonal(
      {
        gender,
        ...(rules.shown('relation') && relativeName.trim() ? { relation, relativeName: relativeName.trim() } : {}),
        ...visibleBody({ marital, mother: mother.trim(), education, occupation, alternate, household: household || undefined, earning: earning || undefined }, rules),
      },
      {
        onSuccess: next => {
          allowLeave();
          openNext(next);
        },
        onError: onError(values),
      },
    ));
  };

  return (
    <ScreenLayout
      title="Personal details"
      subtitle={stepSubtitle(customer.name)}
      footer={
        <ActionBar
          next="Address"
          hint={formError ? <SaveError error={formError} onClose={dismiss} /> : blank ?? 'Needs internet'}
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
          <FormField label="Gender" required pullUp error={serverField('gender')}>
            <AppDropdown value={gender} options={genders} onSelect={setGender} sheetTitle="Gender" placeholder="Select" />
          </FormField>
          {rules.shown('marital') ? (
            <FormField label="Marital status" {...rules.label('marital')} pullUp error={serverField('marital')}>
              <AppDropdown value={marital} options={maritals} onSelect={setMarital} sheetTitle="Marital status" placeholder="Select" />
            </FormField>
          ) : null}
        </FormRow>
        {rules.shown('relation') ? (
          <FormField label="Husband or father" {...rules.label('relation')} error={serverField('relation')}>
            <ChipGroup compact options={relations} value={relation} onChange={setRelation} />
          </FormField>
        ) : null}
        <FormRow>
          {rules.shown('relation') ? (
          <AppTextInput
            title={`${relation} name`}
            {...rules.label('relation')}
            maxLength={200}
            value={relativeName}
            onChangeText={setRelativeName}
            autoCapitalize="words"
            isError={!!serverField('relativeName') || (tried && !relativeOk)}
            errorMessage={serverField('relativeName') || `Enter the ${relation.toLowerCase()}'s name`}
            helperText={careOf?.name && relativeName === careOf.name ? 'From Aadhaar' : undefined}
          />
          ) : null}
          {rules.shown('mother') ? (
            <AppTextInput
              title="Mother’s name"
              maxLength={200}
              {...rules.label('mother')}
              value={mother}
              onChangeText={setMother}
              autoCapitalize="words"
              isError={!!serverField('mother') || (tried && !motherOk)}
              errorMessage={serverField('mother') || 'Enter the mother’s name'}
            />
          ) : null}
        </FormRow>
        <FormRow>
          {rules.shown('education') ? (
            <FormField label="Education" {...rules.label('education')} pullUp error={serverField('education')}>
              <AppDropdown value={education} options={educations} onSelect={setEducation} sheetTitle="Education" placeholder="Select" />
            </FormField>
          ) : null}
          {rules.shown('occupation') ? (
            <FormField label="Occupation" {...rules.label('occupation')} pullUp error={serverField('occupation')}>
              <AppDropdown value={occupation} options={occupations} onSelect={setOccupation} sheetTitle="Occupation" placeholder="Select" />
            </FormField>
          ) : null}
        </FormRow>
      </SectionCard>

      <SectionCard title="Contact & household" icon="home2" bodyStyle={formBody}>
        <FormRow>
          <AppTextInput title="Mobile · OTP ✓" locked value={maskMobile(customer.mobile)} />
          {rules.shown('alternate') ? (
            <AppTextInput
              title="Alternate mobile"
              {...rules.label('alternate')}
              placeholder="10 digits"
              keyboardType="number-pad"
              maxLength={10}
              value={alternate}
              onChangeText={t => setAlternate(t.replace(/\D/g, ''))}
              isError={!!serverField('alternate') || (!alternateOk && (tried || alternate.length === 10))}
              errorMessage={alternateError}
            />
          ) : null}
        </FormRow>
        <FormRow>
          {rules.shown('household') ? (
            <FormField label="Household members" {...rules.label('household')} error={serverField('household')}>
              <Stepper
                value={household}
                min={least('household')}
                max={householdMax}
                onChange={v => {
                  setHousehold(v);
                  if (v) setEarning(e => Math.min(e, v));
                }}
              />
            </FormField>
          ) : null}
          {rules.shown('earning') ? (
            <FormField label="Earning members" {...rules.label('earning')} error={serverField('earning')}>
              <Stepper value={earning} min={least('earning')} max={household || householdMax} onChange={setEarning} />
            </FormField>
          ) : null}
        </FormRow>
        {rules.shown('household') ? (
          <AppText variant="xs" tone="muted" style={styles.hint}>Household = husband, wife and unmarried children</AppText>
        ) : null}
      </SectionCard>
    </ScreenLayout>
  );
};

export default PersonalDetailsScreen;
