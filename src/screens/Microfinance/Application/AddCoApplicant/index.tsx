import React, { useState } from 'react';
import { useNavigation } from '@react-navigation/native';
import {
  ActionBar, AppDatePicker, AppDropdown, AppTextInput, Card, ChipGroup, Field, FieldRow, ListRow, ScreenLayout, SectionCard, StatusChip,
} from '../../../../components';
import { MFI_ROUTES } from '../../../../utils/const';
import { useDiscardGuard } from '../../../../utils/hooks/useDiscardGuard';
import { useToast } from '../../../../utils/provider/toastProvider';
import { maskAadhaar } from '../../../../utils/format';
import { useDirty } from '../../Onboarding/hooks';
import { PEOPLE } from '../../mock';
import { CO_APPLICANT, DEMO_TODAY, OCCUPATIONS } from '../const';
import { STEP } from '../../const';
import { ageOn } from '../LoanApplication/utils';
import VerifiedMobile from './VerifiedMobile';
import { MIN_AGE, PAN_FORMAT, RELATIONSHIPS } from './const';
import { styles } from './styles';

/** S57 (JLG): the one required co-applicant. Mobile and Aadhaar arrive already verified; Voter ID and PAN are optional. */
const AddCoApplicantScreen = () => {
  const navigation = useNavigation<any>();
  const toast = useToast();
  const [name, setName] = useState(CO_APPLICANT.name);
  const [relation, setRelation] = useState(CO_APPLICANT.relation);
  const [dob, setDob] = useState(CO_APPLICANT.dob);
  const [occupation, setOccupation] = useState(CO_APPLICANT.occupation);
  const [voterId, setVoterId] = useState(CO_APPLICANT.voterId);
  const [pan, setPan] = useState('');
  const { allowLeave } = useDiscardGuard(useDirty({ name, relation, dob, occupation, voterId, pan }));

  const age = ageOn(dob, DEMO_TODAY);
  const underage = age !== null && age < MIN_AGE;
  const badPan = pan.length > 0 && !PAN_FORMAT.test(pan);
  const valid = name.trim().length > 1 && age !== null && !underage && !!occupation && !badPan;

  const why = name.trim().length < 2
    ? 'Enter the full name'
    : age === null
      ? 'Select the date of birth'
      : underage
        ? `The co-applicant must be ${MIN_AGE} or older`
        : badPan
          ? 'Fix the PAN or clear it'
          : undefined;

  const save = () => {
    allowLeave();
    toast.show('Co-applicant saved');
    navigation.navigate(MFI_ROUTES.LOAN_APPLICATION, undefined, { pop: true, merge: true });
  };

  return (
    <ScreenLayout
      title="Co-applicant"
      subtitle={`Step ${STEP.apply} of 10 · ${PEOPLE.sunita.appId} · required, 1`}
      closeIcon
      footer={
        <ActionBar
          next="Back to the loan application"
          hint={why ?? 'Credit check runs next'}
          actions={[{ label: 'Save co-applicant', disabled: !valid, onPress: save }]}
        />
      }>
      <SectionCard title="Who" icon="user" bodyStyle={styles.body}>
        <AppTextInput title="Full name" required value={name} onChangeText={setName} autoCapitalize="words" />
        <Field label="Relationship" required>
          <ChipGroup options={RELATIONSHIPS.map(r => ({ label: r, value: r }))} value={relation} onChange={setRelation} />
        </Field>
        <FieldRow>
          <AppDatePicker
            title={`Date of birth${age !== null ? ` · ${age}` : ''} *`}
            value={dob}
            maxDate={DEMO_TODAY}
            onChange={setDob}
            isError={underage}
            errorMessage={`Must be ${MIN_AGE} or older`}
          />
          <AppDropdown
            title="Occupation *"
            sheetTitle="Occupation"
            value={occupation}
            options={OCCUPATIONS}
            onSelect={setOccupation}
          />
        </FieldRow>
      </SectionCard>

      <SectionCard title="Verify" icon="shieldCheck" bodyStyle={styles.body}>
        <VerifiedMobile mobile={CO_APPLICANT.mobile} />
        <Card variant="well" padded={false} style={styles.aadhaar}>
          <ListRow
            icon="fingerprint"
            tone="success"
            title={maskAadhaar(CO_APPLICANT.aadhaarLast4)}
            subtitle="Aadhaar verified by OTP · name, DOB match"
            right={<StatusChip label="Verified" tone="success" icon="shieldCheck" size="sm" />}
          />
        </Card>
        <FieldRow>
          <AppTextInput title="Voter ID" optional autoCapitalize="characters" maxLength={10} value={voterId} onChangeText={t => setVoterId(t.toUpperCase())} />
          <AppTextInput
            title="PAN"
            optional
            placeholder="ABCDE1234F"
            autoCapitalize="characters"
            maxLength={10}
            value={pan}
            onChangeText={t => setPan(t.toUpperCase())}
            isError={badPan}
            errorMessage="Enter a valid PAN"
          />
        </FieldRow>
      </SectionCard>
    </ScreenLayout>
  );
};

export default AddCoApplicantScreen;
