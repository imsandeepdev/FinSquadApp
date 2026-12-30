import React from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, Path, Rect, Stop } from 'react-native-svg';
import { useTheme } from '../../../../common/utils/provider/themeProvider';
import { responsiveSize as rs } from '../../../../common/res';

interface Props {
  width: number;
  height: number;
  /** warm = the live photo, cool = the Aadhaar photo. */
  tone?: 'cool' | 'warm';
}

// Placeholder photo art (no real photos in the mock), so these literals are the one allowed hex exception.
const ART = {
  cool: { top: '#C3CBD6', bottom: '#8E99A8' },
  warm: { top: '#D9C7BA', bottom: '#A58B7A' },
};

const styles = StyleSheet.create({
  box: { borderRadius: rs(8), overflow: 'hidden', borderWidth: 1 },
});

/** Portrait placeholder: person silhouette on a soft gradient. */
const FacePhoto: React.FC<Props> = ({ width, height, tone = 'cool' }) => {
  const { theme: { themeColor: c } } = useTheme();
  return (
    <View style={[styles.box, { width: rs(width), height: rs(height), borderColor: c.borderColor }]}>
      <Svg width="100%" height="100%" viewBox="0 0 64 86" preserveAspectRatio="xMidYMid slice">
        <Defs>
          <LinearGradient id="bg" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={ART[tone].top} />
            <Stop offset="1" stopColor={ART[tone].bottom} />
          </LinearGradient>
        </Defs>
        <Rect width="64" height="86" fill="url(#bg)" />
        <Circle cx="32" cy="32" r="13" fill="#EEF0F2" />
        <Path d="M5 86c0-17 12-30 27-30s27 13 27 30z" fill="#EEF0F2" />
      </Svg>
    </View>
  );
};

export default FacePhoto;
