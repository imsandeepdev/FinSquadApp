import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import AppText from '../AppText';
import AppIcon from '../AppIcon';
import { useTheme } from '../../utils/provider/themeProvider';
import { responsiveSize as rs } from '../../res';

export type TimelineStatus = 'done' | 'current' | 'pending' | 'locked' | 'failed' | 'skipped';

export interface TimelineItem {
  title: string;
  subtitle?: string;
  status: TimelineStatus;
  /** Chip / action on the right of the row. */
  right?: React.ReactNode;
  onPress?: () => void;
}

const NODE = 30;

/** Vertical stepper: graphite tick = done, crimson ring = current, grey ring = pending. */
const Timeline: React.FC<{ items: TimelineItem[] }> = ({ items }) => {
  const { theme: { themeColor: c } } = useTheme();
  return (
    <View>
      {items.map((it, i) => {
        const last = i === items.length - 1;
        const muted = it.status === 'pending' || it.status === 'locked' || it.status === 'skipped';
        return (
          <Pressable key={`${it.title}-${i}`} disabled={!it.onPress} onPress={it.onPress} style={styles.row}>
            <View style={styles.rail}>
              <View
                style={[
                  styles.node,
                  it.status === 'done' && { backgroundColor: c.primaryLightText, borderColor: c.primaryLightText },
                  it.status === 'current' && { borderColor: c.appColor, borderWidth: 3, backgroundColor: c.cardColor, shadowColor: c.appColor, shadowOpacity: 0.25, shadowRadius: 4, shadowOffset: { width: 0, height: 0 } },
                  it.status === 'failed' && { borderColor: c.tone.danger.solid, backgroundColor: c.tone.danger.bg },
                  (it.status === 'pending' || it.status === 'locked' || it.status === 'skipped') && { borderColor: c.borderStrong, backgroundColor: c.cardColor },
                  (it.status === 'locked' || it.status === 'skipped') && { borderStyle: 'dashed' },
                ]}>
                {it.status === 'done' ? <AppIcon name="check" size={16} color={c.white} strokeWidth={3} /> : null}
                {it.status === 'failed' ? <AppIcon name="x" size={16} color={c.tone.danger.fg} strokeWidth={3} /> : null}
                {it.status === 'locked' ? <AppIcon name="lock" size={14} color={c.textSubtle} /> : null}
                {it.status === 'skipped' ? <AppIcon name="minus" size={14} color={c.textSubtle} /> : null}
              </View>
              {!last ? <View style={[styles.line, { backgroundColor: it.status === 'done' ? c.primaryLightText : c.borderColor }]} /> : null}
            </View>
            <View style={[styles.body, last && { paddingBottom: 0 }]}>
              <View style={{ flex: 1 }}>
                <AppText variant="body" bold tone={muted ? 'muted' : 'default'}>{it.title}</AppText>
                {it.subtitle ? <AppText variant="xs" tone="muted">{it.subtitle}</AppText> : null}
              </View>
              {it.right}
            </View>
          </Pressable>
        );
      })}
    </View>
  );
};

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: rs(12) },
  rail: { alignItems: 'center', width: rs(NODE) },
  node: { width: rs(NODE), height: rs(NODE), borderRadius: rs(NODE / 2), borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  line: { width: 2, flex: 1, marginVertical: 2 },
  body: { flex: 1, flexDirection: 'row', alignItems: 'flex-start', gap: rs(8), paddingTop: rs(3), paddingBottom: rs(18) },
});

export default Timeline;
