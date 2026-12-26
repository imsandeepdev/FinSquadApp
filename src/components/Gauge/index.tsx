import React, { useEffect, useRef, useState } from 'react';
import { Animated, View } from 'react-native';
import Svg, { Circle, Line, Path } from 'react-native-svg';
import AppText from '../AppText';
import { useTheme } from '../../utils/provider/themeProvider';
import { responsiveSize as rs } from '../../res';
import { EASE_OUT, motionEnabled } from '../../utils/motion';

const MIN = 300;
const MAX = 900;
const CX = 110;
const CY = 108;
const R = 82;
// CIBIL bands per the spec: 300-549 poor, 550-649 fair, 650-749 good, 750-900 excellent
const BANDS = [
  { key: 'poor', from: 300, to: 550, label: 'Poor' },
  { key: 'fair', from: 550, to: 650, label: 'Fair' },
  { key: 'good', from: 650, to: 750, label: 'Good' },
  { key: 'excellent', from: 750, to: 900, label: 'Excellent' },
] as const;

const pt = (score: number, r = R) => {
  const a = Math.PI * (1 - (score - MIN) / (MAX - MIN));
  return { x: CX + r * Math.cos(a), y: CY - r * Math.sin(a) };
};
const arc = (from: number, to: number) => {
  const a = pt(from);
  const b = pt(to);
  return `M ${a.x} ${a.y} A ${R} ${R} 0 0 1 ${b.x} ${b.y}`;
};
export const bandOf = (score: number) => BANDS.find(b => score < b.to) ?? BANDS[3];

interface Props {
  /** null = new to credit (no score). */
  score: number | null;
  width?: number;
}

/** CIBIL dial 300..900 with the active band highlighted and the score below. */
const Gauge: React.FC<Props> = ({ score, width = 260 }) => {
  const { theme: { themeColor: c } } = useTheme();
  const w = rs(width);
  const band = score === null ? null : bandOf(score);
  const [shown, setShown] = useState(score === null || !motionEnabled() ? score ?? MIN : MIN);
  const sweep = useRef(new Animated.Value(motionEnabled() ? MIN : score ?? MIN)).current;
  useEffect(() => {
    if (score === null || !motionEnabled()) {
      setShown(score ?? MIN);
      return;
    }
    const id = sweep.addListener(({ value }) => setShown(value));
    Animated.timing(sweep, { toValue: score, duration: 1100, delay: 150, easing: EASE_OUT, useNativeDriver: false }).start();
    return () => sweep.removeListener(id);
  }, [score, sweep]);
  const needle = score === null ? null : pt(shown, R - 14);
  return (
    <View style={{ alignItems: 'center' }}>
      <Svg width={w} height={w * 0.56} viewBox="0 0 220 124">
        {BANDS.map(b => (
          <Path
            key={b.key}
            d={arc(b.from + 1, b.to - 1)}
            stroke={c.cibil[b.key]}
            strokeOpacity={band?.key === b.key ? 1 : 0.2}
            strokeWidth={22}
            fill="none"
          />
        ))}
        {needle ? (
          <>
            <Line x1={CX} y1={CY} x2={needle.x} y2={needle.y} stroke={c.ink} strokeWidth={3.5} strokeLinecap="round" />
            <Circle cx={CX} cy={CY} r={7} fill={c.cardColor} stroke={c.ink} strokeWidth={3.5} />
          </>
        ) : null}
      </Svg>
      <View style={{ position: 'absolute', left: rs(8), bottom: w * 0.56 * 0.0 + rs(78) }}>
        <AppText variant="caption" tone="muted">{MIN}</AppText>
      </View>
      <View style={{ position: 'absolute', right: rs(8), bottom: rs(78) }}>
        <AppText variant="caption" tone="muted">{MAX}</AppText>
      </View>
      <AppText variant="display" num style={{ fontSize: rs(52), lineHeight: rs(56), marginTop: rs(2) }}>
        {score === null ? '—' : Math.round(shown)}
      </AppText>
      <AppText variant="caps" style={{ color: band ? c.cibil[band.key] : c.textMuted, fontSize: rs(13), letterSpacing: 1.6 }}>
        {band ? band.label : 'No score · new to credit'}
      </AppText>
    </View>
  );
};

export default Gauge;
