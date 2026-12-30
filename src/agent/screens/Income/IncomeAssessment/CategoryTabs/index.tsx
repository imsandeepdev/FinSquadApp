import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { AppText } from '../../../../../common/components';
import { useTheme } from '../../../../../common/utils/provider/themeProvider';
import { responsiveSize as rs } from '../../../../../common/res';
import { CATEGORIES, CATEGORY_ORDER } from '../const';
import { Category } from '../types';

interface Props {
  value: Category;
  onChange: (c: Category) => void;
}

/**
 * Agriculture | Manufacturing | Trading | Service. Same look as SegmentedControl, but tabs
 * are weighted by label length so "Manufacturing" is not clipped on a 360 px phone.
 */
const CategoryTabs: React.FC<Props> = ({ value, onChange }) => {
  const { theme: { themeColor: c } } = useTheme();
  return (
    <View style={[styles.track, { backgroundColor: c.surface3, borderColor: c.borderSubtle }]}>
      {CATEGORY_ORDER.map(k => {
        const on = k === value;
        const label = CATEGORIES[k].label;
        return (
          <Pressable
            key={k}
            onPress={() => onChange(k)}
            style={[styles.item, { flex: label.length }, on && [styles.on, { backgroundColor: c.cardColor }]]}>
            <AppText variant="sm" tone={on ? 'default' : 'muted'} bold={on} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.85}>{label}</AppText>
          </Pressable>
        );
      })}
    </View>
  );
};

const styles = StyleSheet.create({
  track: { flexDirection: 'row', height: rs(44), borderRadius: rs(10), borderWidth: 1, padding: 3, gap: 2 },
  on: { shadowColor: '#111317', shadowOpacity: 0.12, shadowRadius: 2, shadowOffset: { width: 0, height: 1 }, elevation: 1 },
  item: { alignItems: 'center', justifyContent: 'center', borderRadius: rs(7), paddingHorizontal: rs(4) },
});

export default CategoryTabs;
