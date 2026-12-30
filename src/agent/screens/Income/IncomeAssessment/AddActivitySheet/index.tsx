import React, { useEffect, useState } from 'react';
import { StyleSheet } from 'react-native';
import { AppButton, BottomSheet, Card, ChipGroup, Field, InfoNote, ListRow, StatusChip } from '../../../../../common/components';
import { formatINR } from '../../../../../common/utils/format';
import { LookupOption } from '../../../../../reduxSaga/TypeRequest/master/masterTypes';
import { CATEGORIES, CATEGORY_ORDER, MAX_ACTIVITIES } from '../const';
import { Activity, Category } from '../types';
import { activityTotals } from '../utils';
import CategoryTabs from '../CategoryTabs';

export interface NewActivity {
  category: Category;
  /** lookups.income.activityTypes code. */
  type: string;
}

interface Props {
  visible: boolean;
  onClose: () => void;
  activities: Activity[];
  nameOf: (a: Activity) => string;
  types: LookupOption[];
  onAdd: (a: NewActivity) => void;
}

/** "Add activity" sheet (160): up to three activities, each with its own income and expenses. */
const AddActivitySheet: React.FC<Props> = ({ visible, onClose, activities, nameOf, types, onAdd }) => {
  const [category, setCategory] = useState<Category>('manufacturing');
  const [type, setType] = useState('');

  useEffect(() => {
    if (!visible) return;
    setCategory(CATEGORY_ORDER.find(c => !activities.some(a => a.category === c)) ?? 'manufacturing');
    setType('');
    // Reset only when the sheet opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible]);

  return (
    <BottomSheet
      visible={visible}
      onClose={onClose}
      title="Add activity"
      meta={`${activities.length + 1} of ${MAX_ACTIVITIES}`}
      footer={<AppButton variant="primary" title="Add activity" disabled={category !== 'salary' && !type} onPress={() => onAdd({ category, type })} />}>
      {activities.map((a, i) => (
        <Card key={a.id} variant="well" padded={false}>
          <ListRow
            icon={CATEGORIES[a.category].icon}
            tone="success"
            title={`${i + 1} · ${nameOf(a)}`}
            subtitle={`${CATEGORIES[a.category].label} · net ${formatINR(activityTotals(a).net)} / month`}
            right={<StatusChip label="Added" tone="success" icon="check" size="sm" />}
          />
        </Card>
      ))}
      <CategoryTabs value={category} onChange={setCategory} />
      {category === 'salary' ? null : (
        <Field label="Activity type" required style={styles.first}>
          <ChipGroup options={types.map(t => ({ label: t.label, value: t.code }))} value={type} onChange={setType} />
        </Field>
      )}
      <InfoNote>Business details, income and expenses for this activity come next · totals add up</InfoNote>
    </BottomSheet>
  );
};

const styles = StyleSheet.create({ first: { marginTop: 0 } });

export default AddActivitySheet;
