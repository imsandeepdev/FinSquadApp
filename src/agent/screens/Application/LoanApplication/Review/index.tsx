import React from 'react';
import { AppButton, InfoNote, KeyValueList, SectionCard } from '../../../../../common/components';
import { KeyValueItem } from '../../../../../common/components/KeyValueList';

interface Props {
  /** Omit when the quote card already shows the loan. */
  loan?: KeyValueItem[];
  people: KeyValueItem[];
  use: KeyValueItem[];
  onSchedule?: () => void;
}

/** Part 4: everything chosen in parts 1-3 as plain lines, the repayment schedule link and who confirms what. */
const Review: React.FC<Props> = ({ loan, people, use, onSchedule }) => (
  <>
    {loan ? (
      <SectionCard title="Loan" icon="banknote" titleStyle="bold">
        <KeyValueList items={loan} divided />
        <AppButton variant="secondary" icon="calendar" title="View repayment schedule" onPress={onSchedule} />
      </SectionCard>
    ) : null}
    <SectionCard title="People" icon="users" titleStyle="bold">
      <KeyValueList items={people} divided />
    </SectionCard>
    <SectionCard title="Loan use" icon="target" titleStyle="bold">
      <KeyValueList items={use} divided />
    </SectionCard>
    {loan ? <InfoNote icon="pen">The customer confirms these terms in stage 6.</InfoNote> : null}
  </>
);

export default Review;
