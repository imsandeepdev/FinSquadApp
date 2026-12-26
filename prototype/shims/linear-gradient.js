// react-native-linear-gradient -> a View with a CSS gradient background (same colors/start/end/locations props).
import React from 'react';
import { View } from 'react-native-web';

const css = ({ colors = [], start = { x: 0.5, y: 0 }, end = { x: 0.5, y: 1 }, locations }) => {
  const dx = end.x - start.x;
  const dy = end.y - start.y;
  // CSS angles: 0deg points up, 90deg points right.
  const deg = (Math.atan2(dx, -dy) * 180) / Math.PI;
  const stops = colors.map((c, i) => (locations ? `${c} ${locations[i] * 100}%` : c));
  return `linear-gradient(${deg}deg, ${stops.join(', ')})`;
};

export default function LinearGradient({ colors, start, end, locations, style, children, ...rest }) {
  return (
    <View {...rest} style={[style, { backgroundImage: css({ colors, start, end, locations }) }]}>
      {children}
    </View>
  );
}
