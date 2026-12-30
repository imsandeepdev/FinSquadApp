import React from 'react';
import { StyleSheet, View } from 'react-native';
import { AppButton, InfoNote, SectionCard } from '../../../../../common/components';
import { responsiveSize as rs } from '../../../../../common/res';
import { IncomeLookups, LookupOption } from '../../../../../reduxSaga/TypeRequest/master/masterTypes';
import { codeLines } from '../api';
import { Earner, Values } from '../types';
import EarnerCard from '../EarnerCard';
import MoneyLines from '../MoneyLines';

interface Props {
  members: Earner[];
  lookups: IncomeLookups;
  occupations: LookupOption[];
  /** Most earners (lookups.income.maxMembers). */
  max: number;
  /** Per earner id and field. */
  errors: Record<number, Record<string, string | undefined>>;
  otherIncome: Values;
  otherIncomeErrors: Record<string, string>;
  onMember: (id: number, patch: Partial<Earner>) => void;
  onAdd: () => void;
  onRemove: (id: number) => void;
  onOtherIncome: (key: string, value: string) => void;
}

/** The spouse is an earner or the co-applicant now: the old "Spouse earnings" line is not offered (a saved amount still shows). */
const HIDDEN_OTHER_INCOME = 'SPOUSE_EARNINGS';

/** Step 1, lower half: who else earns at home, and income that is nobody's work (pension, rent). */
const MembersSection: React.FC<Props> = ({ members, lookups, occupations, max, errors, otherIncome, otherIncomeErrors, onMember, onAdd, onRemove, onOtherIncome }) => (
  <>
    {members.map((m, i) => (
      <EarnerCard
        key={m.id}
        title={`Earner ${i + 1}${m.name.trim() ? ` · ${m.name.trim()}` : ''}`}
        earner={m}
        relations={lookups.relations ?? []}
        occupations={occupations}
        errors={errors[m.id]}
        onChange={patch => onMember(m.id, patch)}
        onRemove={() => onRemove(m.id)}
      />
    ))}
    {members.length < max ? <AppButton variant="secondary" icon="plus" title="Add an earner at home" onPress={onAdd} /> : null}
    <InfoNote>Only her husband and unmarried children count for the loan. Other earners are saved, but do not raise it. Add the co-applicant on the next step, not here.</InfoNote>
    <SectionCard title="Other household income" icon="users" meta="₹ / month" flush>
      <View style={styles.padded}>
        <MoneyLines
          lines={codeLines(lookups.otherIncome.filter(o => o.code !== HIDDEN_OTHER_INCOME), otherIncome)}
          values={otherIncome}
          errors={otherIncomeErrors}
          onChange={onOtherIncome}
        />
      </View>
    </SectionCard>
  </>
);

const styles = StyleSheet.create({ padded: { paddingHorizontal: rs(14), paddingVertical: rs(6) } });

export default MembersSection;
