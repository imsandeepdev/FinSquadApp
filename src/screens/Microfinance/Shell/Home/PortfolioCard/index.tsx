import React from 'react';
import { View } from 'react-native';
import { AnimatedNumber, AppIcon, AppText, Card } from '../../../../../components';
import { TextTone } from '../../../../../components/AppText';
import { useTheme } from '../../../../../utils/provider/themeProvider';
import SectionHead from '../SectionHead';
import { formatMoney } from '../../../../../utils/format';
import { HomeData } from '../../../../../reduxSaga/TypeRequest/home/homeTypes';
import { shortMoney } from '../view';
import { styles } from './styles';

interface Tile {
  label: string;
  value: number;
  format: (n: number) => string;
  sub: string;
  tone?: TextTone;
}

type Portfolio = NonNullable<HomeData['portfolio']>;
const pct = (n: number) => `${Math.round(n * 10) / 10}%`;

/** Efficiency is coloured by its target, PAR 30 by its limit; null (nothing to count) shows "–". */
const tilesOf = (p: Portfolio, overdue: HomeData['overdue']): Tile[] => [
  { label: 'Active loans', value: p.activeLoans, format: n => String(Math.round(n)), sub: overdue?.customers ? `${overdue.customers} overdue` : 'None overdue' },
  { label: 'Outstanding', value: p.outstanding, format: n => shortMoney(n), sub: 'principal' },
  {
    label: 'Efficiency',
    value: p.efficiency ?? 0,
    format: n => (p.efficiency === null ? '–' : pct(n)),
    sub: p.efficiency === null ? `nothing due in ${p.efficiencyDays} days` : `target ${p.efficiencyTarget}% · last ${p.efficiencyDays} days`,
    tone: p.efficiency === null ? undefined : p.efficiency >= p.efficiencyTarget ? 'success' : 'warning',
  },
  {
    label: 'PAR 30',
    value: p.par30 ?? 0,
    format: n => (p.par30 === null ? '–' : pct(n)),
    sub: p.par30 === null ? 'no running loan' : `limit ${p.parLimit}%`,
    tone: p.par30 === null ? undefined : p.par30 <= p.parLimit ? 'success' : 'danger',
  },
];

interface Props {
  portfolio: Portfolio;
  overdue: HomeData['overdue'];
  /** When the numbers were read, "08:12". */
  updated?: string;
  offline: boolean;
}

/** My portfolio (74): active loans, outstanding principal, efficiency, PAR 30, and what was paid out this month. Needs internet to refresh. */
const PortfolioCard: React.FC<Props> = ({ portfolio, overdue, updated, offline }) => {
  const { theme: { themeColor } } = useTheme();
  return (
    <View style={styles.wrap}>
      <SectionHead title="My portfolio" right={updated ? `${offline ? 'Last read' : 'Updated'} ${updated}` : undefined} />
      <View style={styles.grid}>
        {tilesOf(portfolio, overdue).map(t => (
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
          <AppText variant="sm" style={styles.flex}>Paid out this month</AppText>
          <AppText variant="sm" bold num>{`${formatMoney(portfolio.disbursedThisMonth.amount)} · ${portfolio.disbursedThisMonth.loans} ${portfolio.disbursedThisMonth.loans === 1 ? 'loan' : 'loans'}`}</AppText>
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
