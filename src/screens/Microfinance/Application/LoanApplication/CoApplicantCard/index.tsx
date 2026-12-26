import React from 'react';
import { AppDatePicker, AppDropdown, AppTextInput, FieldRow, SectionCard, Toggle } from '../../../../../components';
import { relationLabel } from '../../../../../reduxSaga/Helper/loan/loanHelper';
import { LookupOption } from '../../../../../reduxSaga/TypeRequest/master/masterTypes';
import { LoanAsks } from '../form';
import { CoApplicantValues } from '../types';
import { ageOn } from '../utils';

interface Props {
  values: CoApplicantValues;
  onChange: (patch: Partial<CoApplicantValues>) => void;
  asks: LoanAsks;
  /** The relation codes of API 19. */
  relations: string[];
  /** lookups.occupation. */
  occupations: LookupOption[];
  /** Her own number on file, masked: a blank field keeps it. */
  savedMobile?: string;
  today: Date;
  /** Message under a field: coApplicant.name, coApplicant.dob, ... */
  errorOf: (field: string) => string | undefined;
}

/** The co-applicant (18-70) of API 20. Whether she is asked, her mobile and her occupation come from the scheme's `fields`. */
const CoApplicantCard: React.FC<Props> = ({ values, onChange, asks, relations, occupations, savedMobile, today, errorOf }) => {
  const { rules } = asks;
  const age = ageOn(values.dob, today);
  const error = (key: string) => {
    const message = errorOf(`coApplicant.${key}`) ?? (key === 'aadhaarLast4' ? errorOf('coApplicant.aadhaar') : undefined);
    return { isError: !!message, errorMessage: message };
  };
  const shared = values.sharesBorrowerMobile;
  return (
    <SectionCard title="Co-applicant" titleStyle="bold" icon="users" meta={rules.needed('coApplicant') ? undefined : 'Optional'}>
      <AppTextInput
        title="Full name"
        maxLength={200}
        required
        placeholder="Co-applicant name"
        autoCapitalize="words"
        value={values.name}
        onChangeText={name => onChange({ name })}
        {...error('name')}
      />
      <FieldRow>
        <AppDropdown
          title="Relationship"
          required
          sheetTitle="Relationship"
          value={values.relation}
          options={relations.map(r => ({ label: relationLabel(r), value: r }))}
          onSelect={relation => onChange({ relation })}
          {...error('relation')}
        />
        <AppDatePicker
          title={`Date of birth${age !== null ? ` · ${age}` : ''}`}
          required
          value={values.dob}
          maxDate={today}
          onChange={dob => onChange({ dob })}
          {...error('dob')}
        />
      </FieldRow>
      {rules.shown('coApplicant.mobile') ? (
        <>
          <AppTextInput
            title="Mobile"
            {...rules.label('coApplicant.mobile')}
            prefix="+91"
            placeholder={savedMobile && !shared ? savedMobile : 'Blank = borrower’s mobile'}
            keyboardType="number-pad"
            maxLength={10}
            value={values.mobile}
            onChangeText={t => onChange({ mobile: t.replace(/\D/g, ''), sharesBorrowerMobile: false })}
            helperText={savedMobile && !shared && !values.mobile ? `Saved ${savedMobile}. Type only to change it.` : undefined}
            {...error('mobile')}
          />
          {savedMobile && !rules.needed('coApplicant.mobile') ? (
            <Toggle label="Use the borrower’s mobile instead" value={shared} onValueChange={on => onChange({ sharesBorrowerMobile: on, mobile: '' })} />
          ) : null}
        </>
      ) : null}
      {rules.shown('coApplicant.occupation') ? (
        <AppDropdown
          title="Occupation"
          required={rules.needed('coApplicant.occupation')}
          sheetTitle="Occupation"
          placeholder={rules.needed('coApplicant.occupation') ? 'Select' : 'Optional'}
          value={values.occupation}
          options={occupations.map(o => ({ label: o.label, value: o.code }))}
          onSelect={occupation => onChange({ occupation })}
          {...error('occupation')}
        />
      ) : null}
      {asks.coAadhaar ? (
        <AppTextInput
          title="Aadhaar · last 4 digits"
          {...rules.label('coApplicant.aadhaar')}
          placeholder="Last 4 digits only"
          keyboardType="number-pad"
          maxLength={4}
          value={values.aadhaarLast4}
          onChangeText={t => onChange({ aadhaarLast4: t.replace(/\D/g, '') })}
          helperText="Never the whole number. The card's photo comes below, with the first 8 digits covered."
          {...error('aadhaarLast4')}
        />
      ) : null}
    </SectionCard>
  );
};

export default CoApplicantCard;
