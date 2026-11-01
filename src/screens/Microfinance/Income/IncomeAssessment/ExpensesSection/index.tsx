import React from 'react';
import { StyleSheet, View } from 'react-native';
import { AppText, Card, KeyValueList, SectionCard } from '../../../../../components';
import { formatINR } from '../../../../../utils/format';
import { responsiveSize as rs } from '../../../../../res';
import { CATEGORIES, OTHER_INCOME_LINES } from '../const';
import { Activity, Values } from '../types';
import { activityTotals, monthly } from '../utils';
import MoneyLines, { TotalStrip } from '../MoneyLines';

interface Props {
  activities: Activity[];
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
const ExpensesSection: React.FC<Props> = ({ activities, otherIncome, netBusiness, onActivityValue, onOtherIncome }) => (
  <>
    {activities.map(a => {
      const cfg = CATEGORIES[a.category];
      const { expenses } = activityTotals(a);
      return cfg.expensesOnActivity ? (
        // Entered next to the income on page 1, so only summarised here.
        <SectionCard key={a.id} title={`${a.details.type} expenses`} icon="receipt" meta="From the activity page" flush>
          <View style={styles.padded}>
            <KeyValueList
              divided
              items={cfg.expenseLines.map(l => ({ label: l.label, value: formatINR(Math.round(monthly(l, a.values))) }))}
            />
          </View>
          <TotalStrip tone="danger" label="Business expenses / month" amount={expenses} />
        </SectionCard>
      ) : (
        <SectionCard key={a.id} title="Farm expenses" icon="receipt" meta="Monthly average" flush>
          <View style={styles.padded}>
            <MoneyLines lines={cfg.expenseLines} values={a.values} onChange={(k, v) => onActivityValue(a.id, k, v)} />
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
        <MoneyLines lines={OTHER_INCOME_LINES} values={otherIncome} onChange={onOtherIncome} />
      </View>
      <View style={styles.hintBox}>
        <AppText variant="xs" tone="muted">Count only husband, wife and unmarried children</AppText>
      </View>
    </SectionCard>
  </>
);

export default ExpensesSection;
