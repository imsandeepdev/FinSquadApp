import React from 'react';
import { View } from 'react-native';
import { AnimatedNumber, AppText, Card } from '../../../../../common/components';
import { useTheme } from '../../../../../common/utils/provider/themeProvider';
import { formatINR } from '../../../../../common/utils/format';
import { Bureau } from '../const';
import { getStyles } from './styles';

/** Lenders | MFI debt | Enquiries: the kit's StatStrip layout, with the numbers counting up. */
const Stats: React.FC<{ bureau: Bureau }> = ({ bureau }) => {
  const { theme: { themeColor: c } } = useTheme();
  const s = getStyles(c);
  const items = [
    { label: 'Lenders', value: bureau.lenders, sub: 'active MFIs' },
    { label: 'MFI debt', value: bureau.outstanding, sub: 'outstanding', format: (n: number) => formatINR(Math.round(n)) },
    { label: 'Enquiries', value: bureau.enquiries, sub: 'last 90 days' },
  ];
  return (
    <Card padded={false} style={s.strip}>
      {items.map((it, i) => (
        <View key={it.label} style={[s.cell, i > 0 && s.divided]}>
          <AppText variant="caps" tone="muted" numberOfLines={1}>{it.label}</AppText>
          <AnimatedNumber variant="h" num value={it.value} format={it.format} numberOfLines={1} adjustsFontSizeToFit />
          <AppText variant="caption" tone="muted" numberOfLines={1}>{it.sub}</AppText>
        </View>
      ))}
    </Card>
  );
};

export default Stats;
