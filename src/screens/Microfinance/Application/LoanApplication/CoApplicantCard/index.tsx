import React from 'react';
import { AppDatePicker, AppDropdown, AppTextInput, FieldRow, SectionCard } from '../../../../../components';
import { DEMO_TODAY } from '../../const';
import { ageOn } from '../utils';

export interface CoApplicantValues {
  name: string;
  /** Server code (HUSBAND, ...). */
  relation: string;
  /** DD/MM/YYYY. */
  dob: string;
  /** Blank = the borrower's mobile. */
  mobile: string;
}

interface Props {
  values: CoApplicantValues;
  onChange: (patch: Partial<CoApplicantValues>) => void;
  /** The relation codes of API 19. */
  relations: string[];
  /** Server messages per field (coApplicant.name, ...). */
  errors?: Partial<Record<keyof CoApplicantValues, string>>;
}

export const CO_APPLICANT_MIN_AGE = 18;
export const CO_APPLICANT_MAX_AGE = 70;

/** "FATHER_IN_LAW" -> "Father in law". */
export const relationLabel = (code: string) => {
  const t = code.toLowerCase().replace(/_/g, ' ');
  return t.charAt(0).toUpperCase() + t.slice(1);
};

/** The one required co-applicant (18-70) of API 20. */
const CoApplicantCard: React.FC<Props> = ({ values, onChange, relations, errors }) => {
  const age = ageOn(values.dob, DEMO_TODAY);
  const outOfRange = age !== null && (age < CO_APPLICANT_MIN_AGE || age > CO_APPLICANT_MAX_AGE);
  return (
    <SectionCard title="Co-applicant" titleStyle="bold" icon="users">
      <AppTextInput
        title="Full name"
        required
        placeholder="Co-applicant name"
        autoCapitalize="words"
        value={values.name}
        onChangeText={name => onChange({ name })}
        isError={!!errors?.name}
        errorMessage={errors?.name}
      />
      <FieldRow>
        <AppDropdown
          title="Relationship *"
          sheetTitle="Relationship"
          value={values.relation}
          options={relations.map(r => ({ label: relationLabel(r), value: r }))}
          onSelect={relation => onChange({ relation })}
        />
        <AppDatePicker
          title={`Date of birth${age !== null ? ` · ${age}` : ''} *`}
          value={values.dob}
          maxDate={DEMO_TODAY}
          onChange={dob => onChange({ dob })}
          isError={outOfRange || !!errors?.dob}
          errorMessage={errors?.dob ?? `Must be ${CO_APPLICANT_MIN_AGE} to ${CO_APPLICANT_MAX_AGE}`}
        />
      </FieldRow>
      <AppTextInput
        title="Mobile"
        optional
        prefix="+91"
        placeholder="Blank = borrower’s mobile"
        keyboardType="number-pad"
        maxLength={10}
        value={values.mobile}
        onChangeText={t => onChange({ mobile: t.replace(/\D/g, '') })}
        isError={!!errors?.mobile}
        errorMessage={errors?.mobile}
      />
    </SectionCard>
  );
};

export default CoApplicantCard;
