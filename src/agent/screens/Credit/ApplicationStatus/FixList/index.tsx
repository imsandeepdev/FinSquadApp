import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { AppButton, AppIcon, AppText, RingProgress, SectionCard } from '../../../../../common/components';
import { useTheme } from '../../../../../common/utils/provider/themeProvider';
import { responsiveSize as rs } from '../../../../../common/res';

export interface FixItem {
  key: string;
  title: string;
  subtitle: string;
  done: boolean;
}

interface Props {
  items: FixItem[];
  onFix: (key: string) => void;
}

/** "To fix" checklist of a sent-back application: numbered ring (open) or green tick (done) per item. */
const FixList: React.FC<Props> = ({ items, onFix }) => {
  const { theme: { themeColor: c } } = useTheme();
  const left = items.filter(i => !i.done).length;
  const done = items.length - left;
  const progress = (
    <View style={styles.progress}>
      <RingProgress percent={(done / items.length) * 100} size={22} stroke={3} tone="success" />
      <AppText variant="xs" tone="muted" num>{done} of {items.length} done</AppText>
    </View>
  );
  return (
    <SectionCard title="To fix" titleStyle="bold" icon="clipboard" meta={progress} flush>
      {items.map((it, i) => (
        <Pressable
          key={it.key}
          disabled={it.done}
          onPress={() => onFix(it.key)}
          style={[styles.row, i > 0 && { borderTopWidth: 1, borderTopColor: c.borderSubtle }]}>
          <View
            style={[
              styles.badge,
              it.done
                ? { backgroundColor: c.tone.success.bg, borderColor: c.tone.success.border }
                : { backgroundColor: c.tone.warning.bg, borderColor: c.tone.warning.solid },
            ]}>
            {it.done ? (
              <AppIcon name="check" size={18} color={c.tone.success.fg} strokeWidth={2.4} />
            ) : (
              <AppText variant="sm" bold style={{ color: c.tone.warning.fg }}>{i + 1}</AppText>
            )}
          </View>
          <View style={{ flex: 1 }}>
            <AppText variant="body" bold>{it.title}</AppText>
            <AppText variant="xs" tone="muted">{it.subtitle}</AppText>
          </View>
          {it.done ? null : <AppButton variant="tonal" size="sm" title="Fix" onPress={() => onFix(it.key)} />}
        </Pressable>
      ))}
    </SectionCard>
  );
};

const styles = StyleSheet.create({
  progress: { flexDirection: 'row', alignItems: 'center', gap: rs(8) },
  row: { flexDirection: 'row', alignItems: 'center', gap: rs(12), paddingHorizontal: rs(14), paddingVertical: rs(12) },
  badge: { width: rs(32), height: rs(32), borderRadius: rs(16), borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
});

export default FixList;
