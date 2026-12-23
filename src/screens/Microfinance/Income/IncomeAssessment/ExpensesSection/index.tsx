import React from 'react';
import { StyleSheet, View } from 'react-native';
import { AppText, Card, KeyValueList, SectionCard } from '../../../../../components';
import { formatINR } from '../../../../../utils/format';
import { responsiveSize as rs } from '../../../../../res';
import { IncomeLookups } from '../../../../../reduxSaga/TypeRequest/master/masterTypes';
import { codeLines, linesOf } from '../api';
import { CATEGORIES } from '../const';
import { Activity, Values } from '../types';
import { activityTotals, monthly } from '../utils';
import MoneyLines, { TotalStrip } from '../MoneyLines';

interface Props {
  activities: Activity[];
  /** Short name of an activity. */
  nameOf: (a: Activity) => string;
  lookups: IncomeLookups;
  /** Server messages: per activity id and line key, and per other-income code. */
  errors: { activities: Record<number, Record<string, string>>; codes: Record<string, string> };
  otherIncome: Values;
  netBusiness: number;
  onActivityValue: (id: number, key: string, value: string) => void;
  onOtherIncome: (key: string, value: string) => void;
}

const styles = StyleSheet.create({
  padded: { paddingHorizontal: rs(14), paddingVertical: rs(6) },
  hintBox: { paddingHorizontal: rs(14), paddingBottom: rs(12) },
  net: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
});

/** Page 2: expenses per activity, the ink "Net business income" bar and other household income (161). */
const ExpensesSection: React.FC<Props> = ({ activities, nameOf, lookups, errors, otherIncome, netBusiness, onActivityValue, onOtherIncome }) => (
  <>
    {activities.map(a => {
      const cfg = CATEGORIES[a.category];
      const { expenses } = activityTotals(a);
      const lines = linesOf(a, lookups).expenses;
      return cfg.expensesOnActivity ? (
        // Entered next to the income on page 1, so only summarised here.
        <SectionCard key={a.id} title={`${nameOf(a)} expenses`} icon="receipt" meta="From the activity page" flush>
          <View style={styles.padded}>
            <KeyValueList
              divided
              items={lines.map(l => ({ label: l.label, value: formatINR(Math.round(monthly(l, a.values))) }))}
            />
          </View>
          <TotalStrip tone="danger" label="Business expenses / month" amount={expenses} />
        </SectionCard>
      ) : (
        <SectionCard key={a.id} title="Farm expenses" icon="receipt" meta="Monthly average" flush>
          <View style={styles.padded}>
            <MoneyLines lines={lines} values={a.values} errors={errors.activities[a.id]} onChange={(k, v) => onActivityValue(a.id, k, v)} />
          </View>
          <TotalStrip tone="danger" label="Business expenses / month" amount={expenses} />
        </SectionCard>
      );
    })}
    <Card variant="ink" style={styles.net}>
      <AppText variant="body" bold tone="inverse">Net business income</AppText>
      <AppText variant="h" num tone="inverse">{formatINR(netBusiness)}</AppText>
    </Card>
    <SectionCard title="Other household income" icon="users" meta="₹ / month" flush>
      <View style={styles.padded}>
        <MoneyLines lines={codeLines(lookups.otherIncome, otherIncome)} values={otherIncome} errors={errors.codes} onChange={onOtherIncome} />
      </View>
      <View style={styles.hintBox}>
        <AppText variant="xs" tone="muted">Count only husband, wife and unmarried children</AppText>
      </View>
    </SectionCard>
  </>
);

export default ExpensesSection;
