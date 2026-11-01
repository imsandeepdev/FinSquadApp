import React, { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { AppButton, AppDropdown, AppTextInput, BottomSheet, Card, ChipGroup, Field, InfoNote, ListRow, StatusChip } from '../../../../../components';
import { responsiveSize as rs } from '../../../../../res';
import { formatINR } from '../../../../../utils/format';
import { CATEGORIES, CATEGORY_ORDER, MAX_ACTIVITIES } from '../const';
import { Activity, Category, Details } from '../types';
import { activityTotals } from '../utils';
import CategoryTabs from '../CategoryTabs';

export type NewActivity = { category: Category } & Pick<Details, 'type' | 'place' | 'years' | 'workers'>;

interface Props {
  visible: boolean;
  onClose: () => void;
  activities: Activity[];
  onAdd: (a: NewActivity) => void;
}

/** "Add activity" sheet (160): up to three activities, each with its own income and expenses. */
const AddActivitySheet: React.FC<Props> = ({ visible, onClose, activities, onAdd }) => {
  const [category, setCategory] = useState<Category>('manufacturing');
  const [type, setType] = useState('');
  const [place, setPlace] = useState('');
  const [years, setYears] = useState('1');
  const [workers, setWorkers] = useState('1');

  useEffect(() => {
    if (!visible) return;
    const first = CATEGORY_ORDER.find(c => !activities.some(a => a.category === c)) ?? 'manufacturing';
    setCategory(first);
    setType('');
    setPlace(CATEGORIES[first].options.place[0]);
    setYears('1');
    setWorkers('1');
    // Reset only when the sheet opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible]);

  const pickCategory = (c: Category) => {
    setCategory(c);
    setType('');
    setPlace(CATEGORIES[c].options.place[0]);
  };

  const cfg = CATEGORIES[category];
  return (
    <BottomSheet
      visible={visible}
      onClose={onClose}
      title="Add activity"
      meta={`${activities.length + 1} of ${MAX_ACTIVITIES}`}
      footer={<AppButton variant="primary" title="Add activity" disabled={!type} onPress={() => onAdd({ category, type, place, years, workers })} />}>
      {activities.map((a, i) => (
        <Card key={a.id} variant="well" padded={false}>
          <ListRow
            icon={CATEGORIES[a.category].icon}
            tone="success"
            title={`${i + 1} · ${a.details.type}`}
            subtitle={`${CATEGORIES[a.category].label} · net ${formatINR(activityTotals(a).net)} / month`}
            right={<StatusChip label="Done" tone="success" icon="shieldCheck" size="sm" />}
          />
        </Card>
      ))}
      <CategoryTabs value={category} onChange={pickCategory} />
      <Field label="Activity type" required style={styles.first}>
        <ChipGroup options={cfg.options.type.map(t => ({ label: t, value: t }))} value={type} onChange={setType} />
      </Field>
      <View style={styles.row}>
        <View style={styles.place}>
          <AppDropdown title="Place" value={place} options={cfg.options.place} onSelect={setPlace} />
        </View>
        <View style={styles.small}>
          <AppTextInput title="Years" value={years} onChangeText={t => setYears(t.replace(/\D/g, ''))} keyboardType="number-pad" maxLength={2} />
        </View>
        <View style={styles.small}>
          <AppTextInput title="Workers" value={workers} onChangeText={t => setWorkers(t.replace(/\D/g, ''))} keyboardType="number-pad" maxLength={2} />
        </View>
      </View>
      <InfoNote>Income and expenses for this activity come next · totals add up</InfoNote>
    </BottomSheet>
  );
};

const styles = StyleSheet.create({
  first: { marginTop: 0 },
  row: { flexDirection: 'row', gap: rs(10) },
  place: { flex: 1.3 },
  small: { flex: 1 },
});

export default AddActivitySheet;
