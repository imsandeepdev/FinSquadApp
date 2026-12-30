import React from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Ellipse, Path, Rect } from 'react-native-svg';
import { useTheme } from '../../../../common/utils/provider/themeProvider';
import { responsiveSize as rs } from '../../../../common/res';
import { getStyles } from './styles';

interface Props {
  height?: number;
  /** Overlay at the bottom-left (GPS chip). */
  left?: React.ReactNode;
  /** Overlay at the bottom-right (Re-capture, Navigate). */
  right?: React.ReactNode;
}

const FIELDS = [
  { x: 12, y: 10, w: 96, h: 50 },
  { x: 236, y: 12, w: 108, h: 38 },
  { x: 20, y: 100, w: 74, h: 40 },
  { x: 252, y: 96, w: 94, h: 44 },
];

/** Placeholder map (fields, stream, roads, accuracy ring, pin) drawn with SVG. Swap for a real map view later. */
const MapPreview: React.FC<Props> = ({ height = 150, left, right }) => {
  const { theme: { themeColor: c } } = useTheme();
  const s = getStyles(c);
  return (
    <View style={[s.box, { height: rs(height) }]}>
      <Svg style={StyleSheet.absoluteFill} viewBox="0 0 358 150" preserveAspectRatio="none">
        {FIELDS.map(f => (
          <Rect key={`${f.x}-${f.y}`} x={f.x} y={f.y} width={f.w} height={f.h} rx={4} fill={c.tone.success.bg} stroke={c.tone.success.border} />
        ))}
        <Path d="M0 64 C60 54 96 80 150 70 L150 79 C96 89 60 63 0 73z" fill={c.tone.info.border} />
        <Path d="M-10 92 L368 54" stroke={c.cardColor} strokeWidth={10} fill="none" />
        <Path d="M200 -10 L170 160" stroke={c.cardColor} strokeWidth={8} fill="none" />
        <Path d="M196 34 L368 124" stroke={c.cardColor} strokeWidth={5} fill="none" />
        <Ellipse cx={186} cy={66} rx={20} ry={20} fill={c.appColor} fillOpacity={0.14} stroke={c.appColor} strokeOpacity={0.5} strokeWidth={1} />
      </Svg>
      <Svg style={s.pin} width={rs(32)} height={rs(32)} viewBox="0 0 24 24">
        <Path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z" fill={c.appColor} stroke={c.white} strokeWidth={1.2} />
        <Circle cx={12} cy={10} r={3} fill={c.white} />
      </Svg>
      {left ? <View style={s.left}>{left}</View> : null}
      {right ? <View style={s.right}>{right}</View> : null}
    </View>
  );
};

export default MapPreview;
