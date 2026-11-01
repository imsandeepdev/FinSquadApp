import React from 'react';
import { View } from 'react-native';
import { AnimatedNumber, AppIcon, AppText, Card } from '../../../../../components';
import { TextTone } from '../../../../../components/AppText';
import { useTheme } from '../../../../../utils/provider/themeProvider';
import SectionHead from '../SectionHead';
import { PORTFOLIO as P } from '../const';
import { styles } from './styles';

interface Tile {
  label: string;
  value: number;
  format: (n: number) => string;
  sub: string;
  tone?: TextTone;
}

const TILES: Tile[] = [
  { label: 'Active loans', value: P.active, format: n => String(Math.round(n)), sub: `${P.disbursedLoans} added this month` },
  { label: 'Outstanding', value: P.outstandingLakh, format: n => `₹${n.toFixed(1)} L`, sub: `across ${P.active} loans` },
  { label: 'Collection efficiency', value: P.efficiency, format: n => `${Math.round(n)} %`, sub: 'Above the 95 % target', tone: 'success' },
  { label: 'PAR 30+', value: P.par30, format: n => `${n.toFixed(1)} %`, sub: 'Close to the 3 % limit', tone: 'warning' },
];

/** My portfolio: four animated figures plus this month's disbursements. Needs internet to refresh. */
const PortfolioCard: React.FC<{ offline: boolean }> = ({ offline }) => {
  const { theme: { themeColor } } = useTheme();
  return (
    <View style={styles.wrap}>
      <SectionHead title="My portfolio" right={offline ? 'Last synced' : 'Updated 08:12'} />
      <View style={styles.grid}>
        {TILES.map(t => (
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
          <AppText variant="sm" style={styles.flex}>Disbursed this month</AppText>
          <AppText variant="sm" bold num>₹{P.disbursedLakh} L · {P.disbursedLoans} loans</AppText>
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
