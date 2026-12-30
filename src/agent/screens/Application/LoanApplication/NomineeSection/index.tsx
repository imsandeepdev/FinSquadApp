import React from 'react';
import { View } from 'react-native';
import { AppDatePicker, AppDropdown, AppText, AppTextInput, FieldRow, SectionCard, StatusChip, Toggle } from '../../../../../common/components';
import { useTheme } from '../../../../../common/utils/provider/themeProvider';
import { relationLabel } from '../../../../../reduxSaga/Helper/loan/loanHelper';
import { LoanAsks } from '../form';
import { CoApplicantValues, NomineeValues } from '../types';
import { ageOn, longDate } from '../utils';
import { getStyles } from './styles';

interface Props {
  asks: LoanAsks;
  onSameChange: (v: boolean) => void;
  values: NomineeValues;
  onChange: (patch: Partial<NomineeValues>) => void;
  /** Shown read-only when the co-applicant is the nominee. */
  coApplicant: CoApplicantValues;
  relations: string[];
  /** The nominee's number on file, masked. */
  savedMobile?: string | null;
  today: Date;
  /** Message under a field: nominee.name, nominee.dob, ... */
  errorOf: (field: string) => string | undefined;
}

const copied = (title: string, value: string) => <AppTextInput title={title} showTitle titleMessage={value} />;

/** Nominee (18 or older): the co-applicant by default, or entered by hand. Without a co-applicant only by hand. */
const NomineeSection: React.FC<Props> = ({ asks, onSameChange, values, onChange, coApplicant, relations, savedMobile, today, errorOf }) => {
  const { theme: { themeColor } } = useTheme();
  const s = getStyles(themeColor);
  const { rules, same, coGiven, nomineeNeeded: required } = asks;
  const age = ageOn(values.dob, today);
  const error = (key: string) => {
    const message = errorOf(`nominee.${key}`) ?? (key === 'aadhaarLast4' ? errorOf('nominee.aadhaar') : undefined);
    return { isError: !!message, errorMessage: message };
  };

  return (
    <SectionCard
      title="Nominee"
      icon="shield"
      meta={
        same ? <StatusChip label="Auto-filled" icon="sparkle" keepCase /> : <AppText variant="xs" tone="muted">{required ? 'one · 100%' : 'Optional'}</AppText>
      }
      bodyStyle={s.body}>
      {coGiven ? (
        <View style={s.tick}>
          <Toggle label="Co-applicant is the nominee" value={same} onValueChange={onSameChange} />
        </View>
      ) : null}
      {same ? (
        <>
          <FieldRow>
            {copied('Full name', coApplicant.name || '–')}
            {copied('Relation', relationLabel(coApplicant.relation) || '–')}
          </FieldRow>
          {copied('Date of birth', longDate(coApplicant.dob) || '–')}
          <AppText variant="xs" tone="muted" style={s.hint}>Copied from co-applicant. Untick to enter a different nominee.</AppText>
        </>
      ) : (
        <>
          <AppTextInput
            title="Full name"
            maxLength={200}
            required={required}
            placeholder="Nominee name"
            autoCapitalize="words"
            value={values.name}
            onChangeText={name => onChange({ name })}
            {...error('name')}
          />
          <FieldRow>
            <AppDropdown
              title="Relationship"
              required={required}
              sheetTitle="Nominee relationship"
              placeholder="Select"
              value={values.relation}
              options={relations.map(r => ({ label: relationLabel(r), value: r }))}
              onSelect={relation => onChange({ relation })}
              {...error('relation')}
            />
            <AppDatePicker
              title={`Date of birth${age !== null ? ` · ${age}` : ''}`}
              required={required}
              value={values.dob}
              maxDate={today}
              onChange={dob => onChange({ dob })}
              {...error('dob')}
            />
          </FieldRow>
          {rules.shown('nominee.mobile') ? (
            <AppTextInput
              title="Mobile"
              {...rules.label('nominee.mobile')}
              prefix="+91"
              placeholder={savedMobile || '10 digits'}
              keyboardType="number-pad"
              maxLength={10}
              value={values.mobile}
              onChangeText={t => onChange({ mobile: t.replace(/\D/g, '') })}
              {...error('mobile')}
            />
          ) : null}
          {asks.nomineeAadhaar ? (
        <AppTextInput
          title="Aadhaar · last 4 digits"
          {...rules.label('nominee.aadhaar')}
          placeholder="Last 4 digits only"
          keyboardType="number-pad"
          maxLength={4}
          value={values.aadhaarLast4}
          onChangeText={t => onChange({ aadhaarLast4: t.replace(/\D/g, '') })}
          helperText="Never the whole number. The card's photo comes below, with the first 8 digits covered."
          {...error('aadhaarLast4')}
        />
          ) : null}
        </>
      )}
    </SectionCard>
  );
};

export default NomineeSection;
