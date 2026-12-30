import React from 'react';
import { Pressable, View } from 'react-native';
import { AnimatedNumber, AppIcon, AppText, PressableScale } from '../../../../../common/components';
import { useTheme } from '../../../../../common/utils/provider/themeProvider';
import { HeroStat } from '../view';
import { getStyles } from './styles';

interface Props {
  items: HeroStat[];
  onPress: (index: number) => void;
  /** Next to "Today's work": "1 meeting · 10:00 AM". */
  pill?: { label: string; onPress: () => void };
  /** The strip under the counts: the next center meeting and its one button. */
  next?: { title: string; subtitle: string; action: string; onPress: () => void };
}

/**
 * Today's work on graphite with a crimson glow: four small boxes in one row, each an icon chip, its number and its name. A count with
 * work in it is a solid crimson box, a 0 stays graphite. Then the next meeting with its button. It all scrolls away under the greeting (collapsing header).
 */
const HeroStats: React.FC<Props> = ({ items, onPress, pill, next }) => {
  const { theme: { themeColor } } = useTheme();
  const s = getStyles(themeColor);
  return (
    <View style={s.panel}>
      {/* The login screen's glow: crimson light low on the right, a faint white one on the left. */}
      <View pointerEvents="none" style={s.glow} />
      <View pointerEvents="none" style={s.glowSoft} />
      <View style={s.head}>
        <AppText style={s.title}>Today’s work</AppText>
        {pill ? (
          <Pressable style={s.pill} onPress={pill.onPress} accessibilityRole="button" hitSlop={8}>
            <AppIcon name="clock" size={14} color={themeColor.white} />
            <AppText variant="xs" bold style={s.pillText}>{pill.label}</AppText>
            <AppIcon name="arrowRight" size={14} color={themeColor.white} />
          </Pressable>
        ) : null}
      </View>

      <View style={s.row}>
        {items.map((st, i) => {
          const hot = !!st.value;
          return (
            // PressableScale styles its inner view, so the column width sits on a wrapper.
            <View key={st.name} style={s.cell}>
              <PressableScale onPress={() => onPress(i)} accessibilityRole="button" accessibilityLabel={`${st.name}: ${st.value ?? 'not known'}`} style={[s.item, hot && s.itemHot]}>
                <View style={[s.chipIcon, hot && s.chipIconHot]}>
                  <AppIcon name={st.icon} size={16} color={hot ? themeColor.white : themeColor.inkMuted} strokeWidth={2} />
                </View>
                {st.value === null ? (
                  <AppText num style={[s.count, !hot && s.countCold]}>–</AppText>
                ) : (
                  <AnimatedNumber num value={st.value} format={n => `${Math.round(n)}${st.more ? '+' : ''}`} style={[s.count, !hot && s.countCold]} />
                )}
                <AppText variant="caption" numberOfLines={2} style={[s.label, hot && s.labelHot]}>{st.label}</AppText>
              </PressableScale>
            </View>
          );
        })}
      </View>

      {next ? (
        <View style={s.strip}>
          <View style={s.stripText}>
            <AppText variant="sm" bold numberOfLines={1} style={s.stripTitle}>{next.title}</AppText>
            <AppText variant="xs" numberOfLines={1} style={s.muted}>{next.subtitle}</AppText>
          </View>
          <Pressable style={s.start} onPress={next.onPress} accessibilityRole="button" accessibilityLabel={`${next.action}: ${next.title}`}>
            <AppText variant="sm" bold style={s.startText}>{next.action}</AppText>
            <AppIcon name="arrowRight" size={14} color={themeColor.white} />
          </Pressable>
        </View>
      ) : null}
    </View>
  );
};

/** The collapsed header's line: one small chip per count, all on one line, crimson when there is work in it. */
export const HeroChips: React.FC<{ items: HeroStat[] }> = ({ items }) => {
  const { theme: { themeColor } } = useTheme();
  const s = getStyles(themeColor);
  return (
    <View style={s.chips}>
      {items.map(st => (
        <View key={st.name} style={[s.chip, !!st.value && s.chipHot]}>
          <AppText bold={!!st.value} numberOfLines={1} style={[s.chipText, st.value ? s.chipTextHot : s.muted]}>{st.chip(st.value ?? '–')}</AppText>
        </View>
      ))}
    </View>
  );
};

export default HeroStats;
