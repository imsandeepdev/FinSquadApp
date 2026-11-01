import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import AppText from '../AppText';
import AppIcon, { IconName } from '../AppIcon';
import Card from '../Card';
import { useTheme } from '../../utils/provider/themeProvider';
import { ToneName } from '../../res/colors/theme.types';
import { responsiveSize as rs } from '../../res';

export interface ListRowProps {
  title: string;
  subtitle?: string;
  icon?: IconName;
  /** Tint of the icon tile. */
  tone?: ToneName;
  /** Replaces the icon tile (avatar, step number). */
  leading?: React.ReactNode;
  /** Chip / count / text on the right. */
  right?: React.ReactNode;
  onPress?: () => void;
  /** Force the chevron on or off (default: shown when pressable and no `right`). */
  chevron?: boolean;
}

/** Icon tile + title + subtitle + right slot. One row of a settings / menu list. */
export const ListRow: React.FC<ListRowProps & { divider?: boolean }> = ({
  title, subtitle, icon, tone = 'neutral', leading, right, onPress, chevron, divider,
}) => {
  const { theme: { themeColor: c } } = useTheme();
  const t = c.tone[tone];
  const showChevron = chevron ?? (!!onPress && !right);
  return (
    <Pressable
      disabled={!onPress}
      onPress={onPress}
      style={({ pressed }) => [styles.row, divider && { borderTopWidth: 1, borderTopColor: c.borderSubtle }, pressed && { backgroundColor: c.surface2 }]}>
      {leading ?? (icon ? (
        <View style={[styles.tile, { backgroundColor: tone === 'neutral' ? c.surface3 : t.bg }]}>
          <AppIcon name={icon} size={20} color={tone === 'neutral' ? c.primaryLightText : t.fg} />
        </View>
      ) : null)}
      <View style={{ flex: 1 }}>
        <AppText variant="body" bold numberOfLines={1}>{title}</AppText>
        {subtitle ? <AppText variant="xs" tone="muted" numberOfLines={2}>{subtitle}</AppText> : null}
      </View>
      {right}
      {showChevron ? <AppIcon name="chevRight" size={18} color={c.textSubtle} /> : null}
    </Pressable>
  );
};

/** A card of ListRows with hairline dividers. */
export const ListCard: React.FC<{ items: ListRowProps[] }> = ({ items }) => (
  <Card padded={false}>
    {items.map((it, i) => (
      <ListRow key={`${it.title}-${i}`} {...it} divider={i > 0} />
    ))}
  </Card>
);

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: rs(12), paddingHorizontal: rs(14), paddingVertical: rs(12), minHeight: rs(60) },
  tile: { width: rs(40), height: rs(40), borderRadius: rs(10), alignItems: 'center', justifyContent: 'center' },
});

export default ListRow;
