import React from 'react';
import { View } from 'react-native';
import { AnimatedNumber, AppIcon, AppText, Card } from '../../../../../components';
import { TextTone } from '../../../../../components/AppText';
import { useTheme } from '../../../../../utils/provider/themeProvider';
import SectionHead from '../SectionHead';
import { formatMoney } from '../../../../../utils/format';
import { Collections } from '../../../../../reduxSaga/TypeRequest/collectTypes';
import { PayoutList } from '../../../../../reduxSaga/TypeRequest/payoutTypes';
import { shortMoney } from '../view';
import { styles } from './styles';

interface Tile {
  label: string;
  value: number;
  format: (n: number) => string;
  sub: string;
  tone?: TextTone;
}

const tilesOf = ({ summary, counts, late }: Collections): Tile[] => {
  const over30 = Object.entries(late).reduce((n, [days, loans]) => n + (days === '1-30' ? 0 : loans), 0);
  return [
    { label: 'Active loans', value: summary.loans, format: n => String(Math.round(n)), sub: `${counts.overdue} overdue` },
    { label: 'Outstanding', value: summary.outstanding, format: n => shortMoney(n), sub: `across ${summary.loans} loans` },
    { label: 'Overdue', value: summary.overdue, format: n => shortMoney(n), sub: counts.overdue ? `on ${counts.overdue} ${counts.overdue === 1 ? 'loan' : 'loans'}` : 'Nothing is late', tone: counts.overdue ? 'danger' : 'success' },
    { label: 'Late over 30 days', value: over30, format: n => String(Math.round(n)), sub: over30 ? 'loans · visit them first' : 'No loan', tone: over30 ? 'warning' : 'success' },
  ];
};

interface Props {
  collections: Collections;
  /** 58: what was paid out today. */
  paidOut?: PayoutList['today'];
  /** When the numbers were read, "08:12". */
  updated?: string;
  offline: boolean;
}

/** My portfolio: four animated figures plus today's payouts. Needs internet to refresh. */
const PortfolioCard: React.FC<Props> = ({ collections, paidOut, updated, offline }) => {
  const { theme: { themeColor } } = useTheme();
  return (
    <View style={styles.wrap}>
      <SectionHead title="My portfolio" right={updated ? `${offline ? 'Last read' : 'Updated'} ${updated}` : undefined} />
      <View style={styles.grid}>
        {tilesOf(collections).map(t => (
          <Card key={t.label} padded={12} style={styles.tile}>
            <AppText variant="caps" tone="muted" numberOfLines={1}>{t.label}</AppText>
            <AnimatedNumber value={t.value} format={t.format} variant="title" tone={t.tone} num style={styles.value} />
            <AppText variant="caption" tone={t.tone ?? 'muted'} numberOfLines={1}>{t.sub}</AppText>
          </Card>
        ))}
      </View>
      <Card variant="well" padded={12}>
        <View style={styles.disbursed}>
          <AppIcon name="banknote" size={18} color={themeColor.textMuted} />
          <AppText variant="sm" style={styles.flex}>Paid out today</AppText>
          <AppText variant="sm" bold num>{paidOut ? `${formatMoney(paidOut.amount)} · ${paidOut.count} ${paidOut.count === 1 ? 'loan' : 'loans'}` : '–'}</AppText>
        </View>
        {offline ? (
          <View style={styles.offline}>
            <AppIcon name="cloudOff" size={14} color={themeColor.textMuted} />
            <AppText variant="caption" tone="muted" style={styles.flex}>Offline · portfolio numbers refresh when you are online.</AppText>
          </View>
        ) : null}
      </Card>
    </View>
  );
};

export default PortfolioCard;
