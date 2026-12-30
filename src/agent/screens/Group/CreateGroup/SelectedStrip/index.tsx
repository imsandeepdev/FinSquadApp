import React from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { AppIcon, AppText, AvatarStack } from '../../../../../common/components';
import { useTheme } from '../../../../../common/utils/provider/themeProvider';
import { responsiveSize as rs } from '../../../../../common/res';

interface Props {
  names: string[];
  onRemove: (index: number) => void;
}

/** Sticky "who I picked" strip above the action bar: overlapping initials and one tap-to-remove chip per person. */
const SelectedStrip: React.FC<Props> = ({ names, onRemove }) => {
  const { theme: { themeColor: c } } = useTheme();
  if (!names.length) return null;
  return (
    <View style={[styles.box, { backgroundColor: c.cardColor, borderTopColor: c.borderColor }]}>
      <View style={styles.head}>
        <AvatarStack names={names} max={5} size={24} />
        <AppText variant="xs" tone="muted" style={{ flex: 1 }}>{`${names.length} picked · tap a name to remove`}</AppText>
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips} keyboardShouldPersistTaps="handled">
        {names.map((n, i) => (
          <Pressable
            key={n}
            onPress={() => onRemove(i)}
            accessibilityLabel={`Remove ${n}`}
            style={[styles.chip, { backgroundColor: c.surface3, borderColor: c.borderColor }]}>
            <AppText variant="xs" bold>{n.split(' ')[0]}</AppText>
            <AppIcon name="x" size={14} color={c.textMuted} />
          </Pressable>
        ))}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  box: { borderTopWidth: 1, paddingHorizontal: rs(16), paddingTop: rs(10), gap: rs(8) },
  head: { flexDirection: 'row', alignItems: 'center', gap: rs(10) },
  chips: { gap: rs(6), paddingBottom: rs(2) },
  chip: { flexDirection: 'row', alignItems: 'center', gap: rs(4), height: rs(30), paddingHorizontal: rs(10), borderRadius: rs(15), borderWidth: 1 },
});

export default SelectedStrip;
