import React from 'react';
import { StyleSheet, View } from 'react-native';
import AppText from '../AppText';
import AppIcon, { IconName } from '../AppIcon';
import Card from '../Card';
import StatusChip from '../StatusChip';
import { useTheme } from '../../utils/provider/themeProvider';
import { responsiveSize as rs } from '../../res';

interface Props {
  /**
   * now = it is the user's turn (crimson accent); waiting = someone else must act;
   * done = nothing left here.
   */
  state?: 'now' | 'waiting' | 'done';
  /** What to do, as a verb phrase: "Collect pledge signatures". */
  title: string;
  /** Why / what exactly: one sentence. */
  description?: string;
  icon?: IconName;
  /** "4 of 5 signed": a small segmented progress under the text. */
  progress?: { done: number; total: number; label?: string };
  /** Who is waiting / how long: "Branch Manager" in the waiting state. */
  who?: string;
  onPress?: () => void;
}

const LABEL = { now: 'Do this now', waiting: 'Waiting', done: 'All set' } as const;

/**
 * The "you are here, do this" card shown at the top of every stage screen.
 * Pair it with one primary button in the ActionBar that performs the same step.
 */
const NextStepCard: React.FC<Props> = ({ state = 'now', title, description, icon, progress, who, onPress }) => {
  const { theme: { themeColor: c } } = useTheme();
  const tone = state === 'now' ? c.appColor : state === 'waiting' ? c.tone.warning.solid : c.tone.success.solid;
  const glyph: IconName = icon ?? (state === 'now' ? 'zap' : state === 'waiting' ? 'clock' : 'checkCircle');
  return (
    <Card padded={false} onPress={onPress} style={styles.card}>
      <View style={[styles.accent, { backgroundColor: tone }]} />
      <View style={styles.body}>
        <View style={[styles.icon, { backgroundColor: state === 'now' ? c.primarySoft : state === 'waiting' ? c.tone.warning.bg : c.tone.success.bg }]}>
          <AppIcon name={glyph} size={22} color={state === 'now' ? c.appColor : state === 'waiting' ? c.tone.warning.fg : c.tone.success.fg} />
        </View>
        <View style={{ flex: 1, gap: rs(2) }}>
          <View style={styles.eyebrow}>
            <AppText variant="caps" tone={state === 'now' ? 'brand' : state === 'waiting' ? 'warning' : 'success'} style={{ fontSize: rs(10.5) }}>
              {LABEL[state]}
            </AppText>
            {who ? <StatusChip label={who} tone={state === 'waiting' ? 'warning' : 'info'} size="sm" icon={state === 'waiting' ? 'clock' : 'user'} keepCase /> : null}
          </View>
          <AppText variant="body" bold>{title}</AppText>
          {description ? <AppText variant="xs" tone="muted">{description}</AppText> : null}
          {progress ? (
            <View style={{ gap: rs(5), marginTop: rs(6) }}>
              <View style={styles.dots}>
                {Array.from({ length: progress.total }).map((_, i) => (
                  <View key={i} style={[styles.dot, { backgroundColor: i < progress.done ? c.primaryLightText : c.borderColor }]} />
                ))}
              </View>
              <AppText variant="caption" tone="muted" num>{progress.label ?? `${progress.done} of ${progress.total} done`}</AppText>
            </View>
          ) : null}
        </View>
        {onPress ? <AppIcon name="chevRight" size={18} color={c.textSubtle} /> : null}
      </View>
    </Card>
  );
};

const styles = StyleSheet.create({
  card: { overflow: 'hidden' },
  accent: { position: 'absolute', left: 0, top: 0, bottom: 0, width: 4 },
  body: { flexDirection: 'row', alignItems: 'center', gap: rs(12), paddingVertical: rs(14), paddingLeft: rs(16), paddingRight: rs(14) },
  icon: { width: rs(42), height: rs(42), borderRadius: rs(12), alignItems: 'center', justifyContent: 'center' },
  eyebrow: { flexDirection: 'row', alignItems: 'center', gap: rs(8) },
  dots: { flexDirection: 'row', gap: rs(4) },
  dot: { flex: 1, height: rs(5), borderRadius: rs(3) },
});

export default NextStepCard;
