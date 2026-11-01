import React from 'react';
import { AppButton, InfoNote, KeyValueList, SectionCard } from '../../../../../components';
import { KeyValueItem } from '../../../../../components/KeyValueList';

interface Props {
  loan: KeyValueItem[];
  people: KeyValueItem[];
  use: KeyValueItem[];
  onSchedule: () => void;
}

/** Part 4: everything chosen in parts 1-3 as plain lines, the repayment schedule link and who confirms what. */
const Review: React.FC<Props> = ({ loan, people, use, onSchedule }) => (
  <>
    <SectionCard title="Loan" icon="banknote" titleStyle="bold">
      <KeyValueList items={loan} divided />
      <AppButton variant="secondary" icon="calendar" title="View repayment schedule" onPress={onSchedule} />
    </SectionCard>
    <SectionCard title="People" icon="users" titleStyle="bold">
      <KeyValueList items={people} divided />
    </SectionCard>
    <SectionCard title="Loan use" icon="target" titleStyle="bold">
      <KeyValueList items={use} divided />
    </SectionCard>
    <InfoNote icon="pen">The customer confirms these terms in stage 6.</InfoNote>
  </>
);

export default Review;
