import React from 'react';
import { StyleSheet, View } from 'react-native';
import { AppText, Column, DataTable, SectionCard, StatusChip } from '../../../../../common/components';
import { formatNumber } from '../../../../../common/utils/format';
import { responsiveSize as rs } from '../../../../../common/res';
import { IncomeLookups } from '../../../../../reduxSaga/TypeRequest/master/masterTypes';
import { codeLines } from '../api';
import { NOT_IN_BUREAU_LINE } from '../const';
import { BureauRow, Values } from '../types';
import { sumValues } from '../utils';
import MoneyLines, { TotalStrip } from '../MoneyLines';

interface Props {
  household: Values;
  lookups: IncomeLookups;
  bureau: BureauRow[];
  score?: number;
  /** When the bureau report was pulled ("15 Dec"), from API 17. */
  checkedOn?: string;
  /** The bureau's name (CRIF High Mark, ...). */
  bureauName?: string;
  notInBureau: string;
  /** Inline message per lookup code (FOOD is required). */
  errors: Record<string, string | undefined>;
  notInBureauError?: string;
  onHousehold: (key: string, value: string) => void;
  onNotInBureau: (value: string) => void;
}

const numberColumn = (key: 'lenders' | 'outstanding' | 'emi' | 'dpd', title: string, flex = 1): Column<BureauRow> => ({
  key,
  title,
  align: 'right',
  flex,
  render: row => <AppText variant="xs" num>{formatNumber(row[key])}</AppText>,
});

const COLUMNS: Column<BureauRow>[] = [
  { key: 'person', title: 'Person', flex: 1.6, render: row => <AppText variant="xs">{row.person}</AppText> },
  numberColumn('lenders', 'Lenders'),
  numberColumn('outstanding', 'Outstanding', 1.4),
  numberColumn('emi', 'EMI / mo'),
  numberColumn('dpd', 'DPD'),
];

const styles = StyleSheet.create({ padded: { paddingHorizontal: rs(14), paddingVertical: rs(6) } });

/** Page 3: household expenses, bureau loans per person (read-only) and loans not in the bureau (162). */
const HouseholdSection: React.FC<Props> = ({ household, lookups, bureau, score, checkedOn, bureauName, notInBureau, errors, notInBureauError, onHousehold, onNotInBureau }) => (
  <>
    <SectionCard title="Household expenses" icon="home2" meta="₹ / month" flush>
      <View style={styles.padded}>
        <MoneyLines lines={codeLines(lookups.householdExpenses, household)} values={household} onChange={onHousehold} errors={errors} />
      </View>
      <TotalStrip tone="danger" label="Household expenses / month" amount={sumValues(household)} />
    </SectionCard>
    <SectionCard
      title={`Existing loans · ${bureauName ?? 'bureau'}`}
      titleStyle="bold"
      icon="database"
      flush
      meta={<StatusChip label={`${score ? `Score ${score}` : 'No score'}${checkedOn ? ` · ${checkedOn}` : ''}`} keepCase size="sm" />}>
      <View style={styles.padded}>
        <DataTable columns={COLUMNS} rows={bureau} />
        <MoneyLines lines={[NOT_IN_BUREAU_LINE]} values={{ notInBureau }} errors={{ notInBureau: notInBureauError }} onChange={(_, v) => onNotInBureau(v)} />
      </View>
    </SectionCard>
  </>
);

export default HouseholdSection;
