import React from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import AppText from '../AppText';
import { useTheme } from '../../utils/provider/themeProvider';
import { initialsOf } from '../../utils/format';
import { responsiveSize as rs } from '../../res';

interface Props {
  name: string;
  /** Current loan stage (1-based). Segments before it are done, this one is crimson. */
  step: number;
  total?: number;
  size?: number;
}

const polar = (cx: number, cy: number, r: number, deg: number) => {
  const a = ((deg - 90) * Math.PI) / 180;
  return { x: cx + r * Math.cos(a), y: cy + r * Math.sin(a) };
};
const arc = (cx: number, cy: number, r: number, from: number, to: number) => {
  const s = polar(cx, cy, r, from);
  const e = polar(cx, cy, r, to);
  return `M ${s.x} ${s.y} A ${r} ${r} 0 0 1 ${e.x} ${e.y}`;
};

/**
 * Avatar wrapped by a segmented ring = the customer's place in the 10-stage loan journey.
 * One glance in a list shows who is early, who is waiting on credit, who is repaying.
 */
const ProgressAvatar: React.FC<Props> = ({ name, step, total = 10, size = 52 }) => {
  const { theme: { themeColor: c } } = useTheme();
  const px = rs(size);
  const stroke = 3;
  const r = px / 2 - stroke / 2;
  const slice = 360 / total;
  const gap = 8;
  const inner = px - (stroke + 5) * 2;
  return (
    <View style={{ width: px, height: px }}>
      <Svg width={px} height={px}>
        {Array.from({ length: total }).map((_, i) => (
          <Path
            key={i}
            d={arc(px / 2, px / 2, r, i * slice + gap / 2, (i + 1) * slice - gap / 2)}
            stroke={i < step - 1 ? c.primaryLightText : i === step - 1 ? c.appColor : c.borderColor}
            strokeWidth={stroke}
            strokeLinecap="round"
            fill="none"
          />
        ))}
      </Svg>
      <View style={[StyleSheet.absoluteFill, { alignItems: 'center', justifyContent: 'center' }]}>
        <View style={{ width: inner, height: inner, borderRadius: inner / 2, backgroundColor: c.surface3, alignItems: 'center', justifyContent: 'center' }}>
          <AppText variant="sm" bold style={{ color: c.primaryLightText, fontSize: inner * 0.36 }}>{initialsOf(name)}</AppText>
        </View>
      </View>
    </View>
  );
};

export default ProgressAvatar;
