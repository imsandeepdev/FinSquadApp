import React from 'react';
import { View } from 'react-native';
import {
  AppDatePicker, AppDropdown, AppText, AppTextInput, Callout, ChipGroup, Field, FieldRow, SectionCard, StatusChip, Toggle,
} from '../../../../../components';
import { useTheme } from '../../../../../utils/provider/themeProvider';
import { maskMobile } from '../../../../../utils/format';
import { DEMO_TODAY } from '../../const';
import { GUARDIAN_RELATIONS, NOMINEE_RELATIONS } from '../const';
import { Nominee } from '../types';
import { ageOn, longDate } from '../utils';
import { getStyles } from './styles';

interface Props {
  /** "Co-applicant is the nominee" (default on, M15). */
  sameAsCoApplicant: boolean;
  onSameChange: (v: boolean) => void;
  nominee: Nominee;
  onChange: (patch: Partial<Nominee>) => void;
  /** Shown read-only when the co-applicant is the nominee. */
  coApplicant: { name: string; relation: string; dob: string; mobile: string };
}

const copied = (title: string, value: string) => <AppTextInput title={title} showTitle titleMessage={value} />;

/** Nominee: copied read-only from the co-applicant, or entered by hand (a minor needs a guardian). */
const NomineeSection: React.FC<Props> = ({ sameAsCoApplicant, onSameChange, nominee, onChange, coApplicant }) => {
  const { theme: { themeColor } } = useTheme();
  const s = getStyles(themeColor);
  const age = ageOn(nominee.dob, DEMO_TODAY);
  const minor = !sameAsCoApplicant && age !== null && age < 18;

  return (
    <>
      <SectionCard
        title="Nominee"
        icon="shield"
        meta={
          sameAsCoApplicant ? (
            <StatusChip label="Auto-filled" icon="sparkle" keepCase />
          ) : (
            <AppText variant="xs" tone="muted">one · 100%</AppText>
          )
        }
        bodyStyle={s.body}>
        <View style={s.tick}>
          <Toggle label="Co-applicant is the nominee" value={sameAsCoApplicant} onValueChange={onSameChange} />
        </View>
        {sameAsCoApplicant ? (
          <>
            <FieldRow>
              {copied('Full name', coApplicant.name || '–')}
              {copied('Relation', coApplicant.relation || '–')}
            </FieldRow>
            <FieldRow>
              {copied('Date of birth', longDate(coApplicant.dob) || '–')}
              {copied('Mobile', coApplicant.mobile ? maskMobile(coApplicant.mobile) : 'Borrower’s mobile')}
            </FieldRow>
            <AppText variant="xs" tone="muted" style={s.hint}>Copied from co-applicant. Untick to enter a different nominee.</AppText>
          </>
        ) : (
          <>
            <FieldRow>
              <AppTextInput title="Full name" required placeholder="As on Aadhaar" value={nominee.name} onChangeText={name => onChange({ name })} />
              <AppDatePicker
                title={`Date of birth${age !== null ? ` · ${age}` : ''} *`}
                value={nominee.dob}
                maxDate={DEMO_TODAY}
                onChange={dob => onChange({ dob })}
              />
            </FieldRow>
            <Field label="Relationship" required>
              <ChipGroup options={NOMINEE_RELATIONS.map(r => ({ label: r, value: r }))} value={nominee.relation} onChange={relation => onChange({ relation })} />
            </Field>
            <AppTextInput
              title="Mobile"
              optional
              prefix="+91"
              placeholder="10 digits"
              keyboardType="number-pad"
              maxLength={10}
              value={nominee.mobile}
              onChangeText={t => onChange({ mobile: t.replace(/\D/g, '') })}
            />
          </>
        )}
      </SectionCard>
      {minor ? (
        <>
          <Callout tone="warning" icon="info" description={`${nominee.name.split(' ')[0] || 'The nominee'} is under 18, so a guardian is needed.`} />
          <SectionCard title="Guardian" icon="users" bodyStyle={s.bodyForm}>
            <FieldRow>
              <AppTextInput title="Guardian name" required value={nominee.guardianName} onChangeText={guardianName => onChange({ guardianName })} />
              <AppDropdown
                title="Relationship *"
                sheetTitle="Guardian relationship"
                value={nominee.guardianRelation}
                options={GUARDIAN_RELATIONS}
                onSelect={guardianRelation => onChange({ guardianRelation })}
              />
            </FieldRow>
          </SectionCard>
        </>
      ) : null}
    </>
  );
};

export default NomineeSection;
