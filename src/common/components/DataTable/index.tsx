import React from 'react';
import { StyleSheet, View } from 'react-native';
import AppText from '../AppText';
import { useTheme } from '../../utils/provider/themeProvider';
import { ToneName } from '../../res/colors/theme.types';
import { responsiveSize as rs } from '../../res';

export interface Column<Row> {
  key: keyof Row & string;
  title: string;
  align?: 'left' | 'right' | 'center';
  /** Relative width (default 1). */
  flex?: number;
  render?: (row: Row) => React.ReactNode;
}

interface Props<Row> {
  columns: Column<Row>[];
  rows: Row[];
  /** Tint a row (holiday-shifted instalment, failed line). */
  rowTone?: (row: Row) => ToneName | undefined;
}

/** Compact numeric table: schedules, bureau loans, instalment lists. */
function DataTable<Row extends Record<string, any>>({ columns, rows, rowTone }: Props<Row>) {
  const { theme: { themeColor: c } } = useTheme();
  const cell = (col: Column<Row>) => ({ flex: col.flex ?? 1, alignItems: col.align === 'right' ? ('flex-end' as const) : col.align === 'center' ? ('center' as const) : ('flex-start' as const) });
  return (
    <View>
      <View style={[styles.row, { borderBottomWidth: 1, borderBottomColor: c.borderColor }]}>
        {columns.map(col => (
          <View key={col.key} style={cell(col)}>
            <AppText variant="caps" tone="muted" style={{ fontSize: rs(10.5) }}>{col.title}</AppText>
          </View>
        ))}
      </View>
      {rows.map((row, i) => {
        const tone = rowTone?.(row);
        return (
          <View
            key={i}
            style={[styles.row, { borderBottomWidth: i === rows.length - 1 ? 0 : 1, borderBottomColor: c.borderSubtle }, tone && { backgroundColor: c.tone[tone].bg }]}>
            {columns.map(col => (
              <View key={col.key} style={cell(col)}>
                {col.render ? col.render(row) : <AppText variant="xs" num>{String(row[col.key] ?? '')}</AppText>}
              </View>
            ))}
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: rs(6), paddingVertical: rs(9), paddingHorizontal: rs(2), minHeight: rs(36) },
});

export default DataTable;
