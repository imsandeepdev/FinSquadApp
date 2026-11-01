import React from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import AppText from '../AppText';
import { useTheme } from '../../utils/provider/themeProvider';
import { responsiveSize as rs } from '../../res';

export interface ChipOption {
  label: string;
  value: string;
  /** Count badge (filter chips: "Draft 3"). */
  count?: number;
}

type Common = {
  options: ChipOption[];
  /** One horizontally scrolling row instead of wrapping (filter bars). */
  scroll?: boolean;
  /** Small & tight (inside a form row). */
  compact?: boolean;
};
type Single = Common & { multi?: false; value: string; onChange: (v: string) => void };
type Multi = Common & { multi: true; value: string[]; onChange: (v: string[]) => void };

/** Pill options: single select (graphite when chosen) or multi select. */
const ChipGroup: React.FC<Single | Multi> = props => {
  const { theme: { themeColor: c } } = useTheme();
  const { options, scroll, compact } = props;
  const isOn = (v: string) => (props.multi ? props.value.includes(v) : props.value === v);
  const toggle = (v: string) => {
    if (props.multi) {
      props.onChange(props.value.includes(v) ? props.value.filter(x => x !== v) : [...props.value, v]);
    } else {
      props.onChange(v);
    }
  };
  const chips = options.map(o => {
    const on = isOn(o.value);
    return (
      <Pressable
        key={o.value}
        onPress={() => toggle(o.value)}
        style={[
          styles.chip,
          { height: rs(compact ? 32 : 36), backgroundColor: on ? c.ink : c.cardColor, borderColor: on ? c.ink : c.borderColor },
        ]}>
        <AppText variant="sm" bold={on} style={{ color: on ? c.white : c.primaryText }}>{o.label}</AppText>
        {o.count !== undefined ? (
          <View style={[styles.count, { backgroundColor: on ? 'rgba(255,255,255,0.22)' : c.surface3 }]}>
            <AppText variant="caption" bold num style={{ color: on ? c.white : c.primaryLightText }}>{o.count}</AppText>
          </View>
        ) : null}
      </Pressable>
    );
  });
  return scroll ? (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row}>{chips}</ScrollView>
  ) : (
    <View style={[styles.row, { flexWrap: 'wrap' }]}>{chips}</View>
  );
};

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: rs(8), alignItems: 'center' },
  chip: { flexDirection: 'row', alignItems: 'center', gap: rs(7), paddingHorizontal: rs(12), borderRadius: rs(8), borderWidth: 1 },
  count: { minWidth: rs(22), height: rs(20), paddingHorizontal: rs(6), borderRadius: rs(4), alignItems: 'center', justifyContent: 'center' },
});

export default ChipGroup;
