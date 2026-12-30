import React from 'react';
import { Pressable, View } from 'react-native';
import { AppDropdown, AppText, AppTextInput, ChipGroup, InfoNote, SectionCard } from '../../../../../common/components';
import { useTheme } from '../../../../../common/utils/provider/themeProvider';
import { FieldRules } from '../../../../../reduxSaga/Helper/common/fieldHelper';
import { IncomeLookups, LookupOption } from '../../../../../reduxSaga/TypeRequest/master/masterTypes';
import { linesOf } from '../api';
import { CATEGORIES, DETAIL_FIELDS, DETAIL_ROWS, SALARY_ROWS } from '../const';
import { Activity, Category, DetailKey } from '../types';
import { activityTotals } from '../utils';
import CategoryTabs from '../CategoryTabs';
import MoneyLines, { TotalStrip } from '../MoneyLines';
import { getStyles } from './styles';

interface Props {
  activities: Activity[];
  current: Activity;
  /** Short name of an activity: its type, or its category until one is chosen. */
  nameOf: (a: Activity) => string;
  lookups: IncomeLookups;
  /** Levels of API 17: which business details show and which are needed. */
  rules: FieldRules;
  /** Server messages of the current activity, by line or detail key. */
  errors?: Record<string, string>;
  canAdd: boolean;
  onSelect: (id: number) => void;
  onCategory: (c: Category) => void;
  onDetail: (key: DetailKey, value: string) => void;
  onValue: (key: string, value: string) => void;
  onAdd: () => void;
}

/** Page 1 of the assessment: category, business details and the income card (156-159). */
const ActivitySection: React.FC<Props> = ({ activities, current, nameOf, lookups, rules, errors, canAdd, onSelect, onCategory, onDetail, onValue, onAdd }) => {
  const { theme: { themeColor } } = useTheme();
  const s = getStyles(themeColor);
  const cfg = CATEGORIES[current.category];
  const { gross } = activityTotals(current);
  const salary = current.category === 'salary';
  const d = current.details;
  // The costs of a business are asked on the Expenses step, with the home costs.
  const lines = linesOf(current, lookups).income;
  const options: Record<'type' | 'place' | 'seasonality', LookupOption[]> = {
    type: lookups.activityTypes,
    place: lookups.placesOfBusiness,
    seasonality: lookups.seasonality,
  };

  const field = (k: DetailKey) => {
    const f = DETAIL_FIELDS[k];
    const common = { title: f.label, value: d[k], required: !f.hint && (!f.level || rules.needed(f.level)), isError: !!errors?.[k], errorMessage: errors?.[k] };
    return (
      <View key={k} style={{ flex: f.flex ?? 1 }}>
        {f.kind === 'text' ? (
          <AppTextInput {...common} required onChangeText={v => onDetail(k, v)} maxLength={k === 'job' ? 60 : 100} placeholder={k === 'job' ? 'For example Cook' : 'Where she works'} />
        ) : f.kind === 'select' ? (
          <AppDropdown
            {...common}
            placeholder="Select"
            options={options[k as keyof typeof options].map(o => ({ label: o.label, value: o.code }))}
            onSelect={v => onDetail(k, v)}
          />
        ) : (
          <AppTextInput {...common} onChangeText={v => onDetail(k, v.replace(/\D/g, ''))} keyboardType="number-pad" maxLength={2} helperText={f.hint} />
        )}
      </View>
    );
  };

  return (
    <>
      {activities.length > 1 ? (
        <ChipGroup
          scroll
          compact
          options={activities.map((a, i) => ({ label: `${i + 1} · ${nameOf(a)}`, value: String(a.id) }))}
          value={String(current.id)}
          onChange={v => onSelect(Number(v))}
        />
      ) : null}
      <CategoryTabs value={current.category} onChange={onCategory} />
      <SectionCard
        title={salary ? 'Job details' : 'Business details'}
        icon="briefcase"
        bodyStyle={s.detailsBody}
        meta={
          canAdd ? (
            <Pressable onPress={onAdd} hitSlop={8}>
              <AppText variant="sm" bold style={s.add}>+ Activity</AppText>
            </Pressable>
          ) : undefined
        }>
        {(salary ? SALARY_ROWS : DETAIL_ROWS).map(row => (
          <View key={row.join()} style={s.fieldRow}>
            {row.filter(k => !DETAIL_FIELDS[k].level || rules.shown(DETAIL_FIELDS[k].level!)).map(field)}
          </View>
        ))}
      </SectionCard>
      {current.category === 'agriculture' ? <InfoNote>Seasonal and yearly amounts are converted to a monthly average.</InfoNote> : null}
      <SectionCard title={cfg.card.title} icon={cfg.card.icon} meta={cfg.card.meta} flush>
        <View style={s.linesBody}>
          <MoneyLines lines={lines} values={{ ...current.values, gross: String(gross) }} onChange={onValue} errors={errors} />
        </View>
        <TotalStrip
          tone="success"
          label={salary ? 'Salary / month' : 'Business income / month'}
          amount={gross}
        />
      </SectionCard>
    </>
  );
};

export default ActivitySection;
