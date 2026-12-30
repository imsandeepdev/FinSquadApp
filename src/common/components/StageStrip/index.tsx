import React, { useEffect, useRef, useState } from 'react';
import { Animated, Pressable, StyleSheet, View } from 'react-native';
import AppText from '../AppText';
import AppIcon, { IconName } from '../AppIcon';
import BottomSheet from '../BottomSheet';
import Timeline from '../Timeline';
import { useTheme } from '../../utils/provider/themeProvider';
import { responsiveSize as rs } from '../../res';
import { motionEnabled } from '../../utils/motion';

export interface StageStripProps {
  /** Current stage, 1-based. */
  step: number;
  total?: number;
  /** Who acts on this stage ("Field officer", "Customer", "Credit team"). */
  actor?: { label: string; icon: IconName };
  /** All stages. When given, tapping the strip opens a "you are here" journey sheet. */
  map?: { step: number; title: string; actor: string; blurb: string }[];
}

/** Segmented progress under the header: graphite = done, crimson = current. */
const StageStrip: React.FC<StageStripProps> = ({ step, total = 10, actor, map }) => {
  const [open, setOpen] = useState(false);
  const { theme: { themeColor: c } } = useTheme();
  const pulse = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    if (!motionEnabled()) {
      return;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 0.25, duration: 900, useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 1, duration: 900, useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [pulse]);
  const strip = (
    <View style={styles.row}>
      <View style={styles.bars}>
        {Array.from({ length: total }).map((_, i) => {
          const n = i + 1;
          const bar = (
            <View
              style={[
                styles.seg,
                { backgroundColor: n < step ? c.primaryLightText : n === step ? c.appColor : c.borderColor },
              ]}
            />
          );
          return n === step ? (
            <View key={i} style={styles.halo}>
              <Animated.View style={[StyleSheet.absoluteFill, { borderRadius: rs(5), backgroundColor: c.primarySoft2, opacity: pulse }]} />
              {bar}
            </View>
          ) : (
            <View key={i} style={styles.slot}>{bar}</View>
          );
        })}
      </View>
      {actor ? (
        <View style={styles.actor}>
          <AppIcon name={actor.icon} size={16} color={c.primaryLightText} />
          <AppText variant="sm" bold numberOfLines={1}>{actor.label}</AppText>
        </View>
      ) : null}
      {map ? <AppIcon name="chevDown" size={16} color={c.textSubtle} /> : null}
    </View>
  );
  if (!map) {
    return strip;
  }
  return (
    <>
      <Pressable onPress={() => setOpen(true)} accessibilityRole="button" accessibilityLabel={`Step ${step} of ${total}. Show all stages`}>
        {strip}
      </Pressable>
      <BottomSheet visible={open} onClose={() => setOpen(false)} title="You are here" meta={`Step ${step} of ${total}`}>
        <AppText variant="sm" tone="muted">Every loan goes through these stages. Your current one is marked.</AppText>
        <Timeline
          items={map.map(m => ({
            title: m.title,
            subtitle: `${m.actor} · ${m.blurb}`,
            status: m.step < step ? 'done' : m.step === step ? 'current' : 'pending',
            right: m.step === step ? <AppText variant="caps" tone="brand" style={{ fontSize: rs(10) }}>You are here</AppText> : undefined,
          }))}
        />
      </BottomSheet>
    </>
  );
};

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: rs(12), paddingHorizontal: rs(16), paddingBottom: rs(8) },
  bars: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: rs(4) },
  slot: { flex: 1 },
  halo: { flex: 1, padding: 2, borderRadius: rs(5), marginHorizontal: -2 },
  seg: { height: rs(5), borderRadius: rs(3) },
  actor: { flexDirection: 'row', alignItems: 'center', gap: rs(6), maxWidth: '38%' },
});

export default StageStrip;
