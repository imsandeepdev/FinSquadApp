import React from 'react';
import { StyleSheet, View } from 'react-native';
import { AppText, Card, SectionCard } from '../../../../../common/components';
import { formatINR } from '../../../../../common/utils/format';
import { responsiveSize as rs } from '../../../../../common/res';
import { IncomeLookups } from '../../../../../reduxSaga/TypeRequest/master/masterTypes';
import { linesOf } from '../api';
import { CATEGORIES } from '../const';
import { Activity } from '../types';
import { activityTotals } from '../utils';
import MoneyLines, { TotalStrip } from '../MoneyLines';

interface Props {
  activities: Activity[];
  /** Short name of an activity. */
  nameOf: (a: Activity) => string;
  lookups: IncomeLookups;
  /** Server messages per activity id and line key. */
  errors: { activities: Record<number, Record<string, string>> };
  netBusiness: number;
  onActivityValue: (id: number, key: string, value: string) => void;
}

const styles = StyleSheet.create({
  padded: { paddingHorizontal: rs(14), paddingVertical: rs(6) },
  net: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
});

/** Step 3, upper half: the costs of every business (a salary has none) and the ink "Net business income" bar. */
const ExpensesSection: React.FC<Props> = ({ activities, nameOf, lookups, errors, netBusiness, onActivityValue }) => (
  <>
    {activities.map(a => {
      const lines = linesOf(a, lookups).expenses;
      if (!lines.length) return null;
      return (
        <SectionCard key={a.id} title={`${nameOf(a)} expenses`} icon="receipt" meta={CATEGORIES[a.category].expensesOnActivity ? '₹ / month' : 'Monthly average'} flush>
          <View style={styles.padded}>
            <MoneyLines lines={lines} values={a.values} errors={errors.activities[a.id]} onChange={(k, v) => onActivityValue(a.id, k, v)} />
          </View>
          <TotalStrip tone="danger" label="Business expenses / month" amount={activityTotals(a).expenses} />
        </SectionCard>
      );
    })}
    <Card variant="ink" style={styles.net}>
      <AppText variant="body" bold tone="inverse">Net business income</AppText>
      <AppText variant="h" num tone="inverse">{formatINR(netBusiness)}</AppText>
    </Card>
  </>
);

export default ExpensesSection;
