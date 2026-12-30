import React from 'react';
import { View } from 'react-native';
import { AnimatedNumber, AppText } from '../../../../common/components';
import { useTheme } from '../../../../common/utils/provider/themeProvider';
import { getStyles } from './styles';

export interface StatRowItem {
  label: string;
  /** A number counts up (shown through `format`); a string is shown as is. */
  value: string | number;
  format?: (n: number) => string;
  /** Tinted cell: overdue money. */
  danger?: boolean;
}

/** Equal columns that sit inside a Card (StatStrip is a card of its own and cannot be nested). */
const StatRow: React.FC<{ items: StatRowItem[]; topBorder?: boolean }> = ({ items, topBorder = true }) => {
  const { theme: { themeColor } } = useTheme();
  const s = getStyles(themeColor);
  return (
    <View style={[s.row, { borderTopWidth: topBorder ? 1 : 0 }]}>
      {items.map((it, i) => {
        const text = { variant: 'h', num: true, tone: it.danger ? 'danger' : 'default', numberOfLines: 1, adjustsFontSizeToFit: true } as const;
        return (
          <View key={it.label} style={[s.cell, i > 0 && { borderLeftWidth: 1 }, it.danger && s.danger]}>
            <AppText variant="caps" tone={it.danger ? 'danger' : 'muted'} numberOfLines={1}>{it.label}</AppText>
            {typeof it.value === 'number' ? (
              <AnimatedNumber {...text} value={it.value} format={it.format} />
            ) : (
              <AppText {...text}>{it.value}</AppText>
            )}
          </View>
        );
      })}
    </View>
  );
};

export default StatRow;
