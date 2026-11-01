import React from 'react';
import { Pressable, View } from 'react-native';
import { AppDropdown, AppText, AppTextInput, ChipGroup, InfoNote, PhotoTile, SectionCard, StatusChip } from '../../../../../components';
import { useTheme } from '../../../../../utils/provider/themeProvider';
import { formatINR } from '../../../../../utils/format';
import { CATEGORIES, DETAIL_FIELDS } from '../const';
import { Activity, Category, DetailKey } from '../types';
import { activityTotals } from '../utils';
import CategoryTabs from '../CategoryTabs';
import MoneyLines, { TotalStrip } from '../MoneyLines';
import { getStyles } from './styles';

interface Props {
  activities: Activity[];
  current: Activity;
  canAdd: boolean;
  onSelect: (id: number) => void;
  onCategory: (c: Category) => void;
  onDetail: (key: DetailKey, value: string) => void;
  onValue: (key: string, value: string) => void;
  onPhoto: () => void;
  onAdd: () => void;
}

/** Page 1 of the assessment: category, business details, photo and the income card (156-159). */
const ActivitySection: React.FC<Props> = ({ activities, current, canAdd, onSelect, onCategory, onDetail, onValue, onPhoto, onAdd }) => {
  const { theme: { themeColor } } = useTheme();
  const s = getStyles(themeColor);
  const cfg = CATEGORIES[current.category];
  const { gross, expenses, net } = activityTotals(current);
  const d = current.details;
  const lines = cfg.expensesOnActivity ? [...cfg.incomeLines, ...cfg.expenseLines] : cfg.incomeLines;

  const field = (k: DetailKey) => {
    const f = DETAIL_FIELDS[k];
    return (
      <View key={k} style={{ flex: f.flex ?? 1 }}>
        {f.kind === 'select' ? (
          <AppDropdown title={f.label} value={d[k]} options={cfg.options[k as 'type' | 'seasonality' | 'place']} onSelect={v => onDetail(k, v)} />
        ) : (
          <AppTextInput
            title={f.label}
            value={d[k]}
            onChangeText={v => onDetail(k, f.kind === 'number' ? v.replace(/\D/g, '') : v)}
            keyboardType={f.kind === 'number' ? 'number-pad' : 'default'}
            maxLength={f.kind === 'number' ? 2 : 30}
          />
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
          options={activities.map((a, i) => ({ label: `${i + 1} · ${a.details.type}`, value: String(a.id) }))}
          value={String(current.id)}
          onChange={v => onSelect(Number(v))}
        />
      ) : null}
      <CategoryTabs value={current.category} onChange={onCategory} />
      <SectionCard
        title="Business details"
        icon="briefcase"
        bodyStyle={s.detailsBody}
        meta={
          canAdd ? (
            <Pressable onPress={onAdd} hitSlop={8}>
              <AppText variant="sm" bold style={{ textDecorationLine: 'underline' }}>+ Activity</AppText>
            </Pressable>
          ) : undefined
        }>
        {cfg.rows.map(row => (
          <View key={row.join()} style={s.fieldRow}>{row.map(field)}</View>
        ))}
        <View style={s.photo}>
          <View style={s.photoTile}>
            <PhotoTile label={d.place} captured={current.photo} onPress={onPhoto} height={52} emptyLabel="Photo" />
          </View>
          <View style={{ flex: 1 }}>
            <AppText variant="sm" bold>Business photo</AppText>
            <AppText variant="caption" tone="muted" num>{current.photo ? '±7 m · 29 Oct, 11:40' : 'Tap to take a geo-tagged photo'}</AppText>
          </View>
          {current.photo ? <StatusChip label="Geo-tagged" tone="success" icon="mapPin" size="sm" /> : null}
        </View>
      </SectionCard>
      {current.category === 'agriculture' ? <InfoNote>Seasonal and yearly amounts are converted to a monthly average.</InfoNote> : null}
      <SectionCard title={cfg.card.title} icon={cfg.card.icon} meta={cfg.card.meta} flush>
        <View style={s.linesBody}>
          <MoneyLines lines={lines} values={{ ...current.values, gross: String(gross) }} onChange={onValue} />
        </View>
        <TotalStrip
          tone="success"
          label={cfg.expensesOnActivity ? `Net business income · ${formatINR(gross)} − ${formatINR(expenses)}` : 'Business income / month'}
          amount={cfg.expensesOnActivity ? net : gross}
        />
      </SectionCard>
    </>
  );
};

export default ActivitySection;
