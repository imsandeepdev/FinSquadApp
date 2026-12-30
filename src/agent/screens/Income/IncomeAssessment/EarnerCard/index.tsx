import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { AppDropdown, AppText, AppTextInput, ChipGroup, Field, SectionCard, StatusChip } from '../../../../../common/components';
import { responsiveSize as rs } from '../../../../../common/res';
import { IncomeLookups, LookupOption } from '../../../../../reduxSaga/TypeRequest/master/masterTypes';
import { earnerCounts } from '../api';
import { CHILDREN, INCOME_TYPES } from '../const';
import { Earner } from '../types';

interface Props {
  title: string;
  earner: Earner;
  relations: NonNullable<IncomeLookups['relations']>;
  /** lookups.occupation: the code is sent. */
  occupations: LookupOption[];
  /** Message per field (name, relation, unmarried, incomeType, occupation, monthlyIncome): what is missing, or the server's. */
  errors?: Record<string, string | undefined>;
  onChange: (patch: Partial<Earner>) => void;
  onRemove?: () => void;
}

const YES_NO = [{ label: 'Unmarried', value: 'yes' }, { label: 'Married', value: 'no' }];

/** One earner of the household, or the co-applicant: who, what work, how much a month. The chip says whether the income counts for the loan. */
const EarnerCard: React.FC<Props> = ({ title, earner: e, relations, occupations, errors = {}, onChange, onRemove }) => {
  const counts = e.relation ? earnerCounts(e, relations) : null;
  // A son or daughter counts only while unmarried: no verdict before that is answered.
  const undecided = CHILDREN.includes(e.relation) && !e.unmarried;
  return (
    <SectionCard
      title={title}
      icon="user"
      bodyStyle={styles.body}
      meta={
        <View style={styles.meta}>
          {counts === null || undecided ? null : (
            <StatusChip label={counts ? 'Counts for the loan' : 'Recorded only'} tone={counts ? 'success' : 'neutral'} keepCase size="sm" />
          )}
          {onRemove ? (
            <Pressable onPress={onRemove} hitSlop={8} accessibilityLabel={`Remove ${title}`}>
              <AppText variant="sm" bold tone="danger">Remove</AppText>
            </Pressable>
          ) : null}
        </View>
      }>
      <AppTextInput
        title="Name"
        required
        placeholder="Full name"
        value={e.name}
        onChangeText={name => onChange({ name })}
        maxLength={100}
        isError={!!errors.name}
        errorMessage={errors.name}
      />
      <AppDropdown
        title="Relation to her"
        required
        placeholder="Select"
        value={e.relation}
        options={relations.map(r => ({ label: r.label, value: r.code }))}
        onSelect={relation => onChange({ relation, unmarried: '' })}
        isError={!!errors.relation}
        errorMessage={errors.relation}
      />
      {CHILDREN.includes(e.relation) ? (
        <Field label="Married?" required>
          <ChipGroup compact options={YES_NO} value={e.unmarried} onChange={v => onChange({ unmarried: v as Earner['unmarried'] })} />
          {errors.unmarried ? <AppText variant="xs" tone="danger">{errors.unmarried}</AppText> : null}
        </Field>
      ) : null}
      <Field label="Income from" required>
        <ChipGroup compact options={INCOME_TYPES} value={e.incomeType} onChange={v => onChange({ incomeType: v as Earner['incomeType'] })} />
        {errors.incomeType ? <AppText variant="xs" tone="danger">{errors.incomeType}</AppText> : null}
      </Field>
      <AppDropdown
        title="Work"
        required
        placeholder="Select"
        value={e.occupation}
        options={occupations.map(o => ({ label: o.label, value: o.code }))}
        onSelect={occupation => onChange({ occupation })}
        isError={!!errors.occupation}
        errorMessage={errors.occupation}
      />
      <AppTextInput
        title="Income a month"
        required
        placeholder="₹ a month"
        value={e.monthlyIncome}
        onChangeText={v => onChange({ monthlyIncome: v.replace(/\D/g, '') })}
        keyboardType="number-pad"
        maxLength={7}
        helperText={e.incomeType === 'BUSINESS' ? 'After the costs of the business' : undefined}
        isError={!!errors.monthlyIncome}
        errorMessage={errors.monthlyIncome}
      />
    </SectionCard>
  );
};

const styles = StyleSheet.create({
  body: { gap: rs(2) },
  meta: { flexDirection: 'row', alignItems: 'center', gap: rs(10) },
});

export default EarnerCard;
