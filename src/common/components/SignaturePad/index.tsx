import React, { useEffect, useMemo, useRef, useState } from 'react';
import { GestureResponderEvent, PanResponder, Pressable, StyleSheet, View } from 'react-native';
import Svg, { Ellipse, Path } from 'react-native-svg';
import AppText from '../AppText';
import { useTheme } from '../../utils/provider/themeProvider';
import { responsiveSize as rs } from '../../res';

interface Props {
  mode: 'sign' | 'thumb';
  /** Called when ink appears (true) or the pad is cleared (false). */
  onChange?: (hasInk: boolean) => void;
  /** Change this number to clear the pad. */
  resetKey?: number;
  height?: number;
  /** Ref to the drawing's <Svg>: its toDataURL() gives the PNG the APIs store (pledge 33, KFS 38). */
  svgRef?: React.Ref<any>;
}

/** More than a dot: the server refuses a pad with nothing or only a dot drawn. */
export const isDrawn = (path: string) => {
  const points = [...path.matchAll(/[ML]([\d.-]+) ([\d.-]+)/g)].map(m => [Number(m[1]), Number(m[2])]);
  const span = (i: 0 | 1) => Math.max(...points.map(p => p[i])) - Math.min(...points.map(p => p[i]));
  return points.length > 2 && Math.max(span(0), span(1)) >= 20;
};

/** Draw-to-sign pad, or a tap-to-stamp thumb pad (the stamp is a mock fingerprint). */
const SignaturePad: React.FC<Props> = ({ mode, onChange, resetKey = 0, height = 200, svgRef }) => {
  const { theme: { themeColor: c } } = useTheme();
  const [path, setPath] = useState('');
  const [stamped, setStamped] = useState(false);
  const cb = useRef(onChange);
  cb.current = onChange;

  useEffect(() => {
    setPath('');
    setStamped(false);
  }, [resetKey, mode]);
  useEffect(() => cb.current?.(mode === 'sign' ? isDrawn(path) : stamped), [path, stamped, mode]);

  // Read the point now: React recycles the touch event, so inside the state updater (run later) nativeEvent is already null.
  const addPoint = (cmd: 'M' | 'L', e: GestureResponderEvent) => {
    const { locationX, locationY } = e.nativeEvent;
    setPath(p => `${p}${cmd}${locationX.toFixed(1)} ${locationY.toFixed(1)} `);
  };
  const pan = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: () => true,
        onPanResponderTerminationRequest: () => false,
        onPanResponderGrant: e => addPoint('M', e),
        onPanResponderMove: e => addPoint('L', e),
      }),
    // setPath is stable, so the first addPoint stays right.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  const ink = '#3B6FD4';
  return (
    <View style={[styles.pad, { height: rs(height), borderColor: c.borderStrong, backgroundColor: c.surface2 }]}>
      {mode === 'sign' ? (
        <View style={StyleSheet.absoluteFill} {...pan.panHandlers}>
          <Svg ref={svgRef} width="100%" height="100%">
            <Path d={path} stroke={ink} strokeWidth={2.5} fill="none" strokeLinecap="round" strokeLinejoin="round" />
          </Svg>
          {!path ? (
            <View style={styles.hint} pointerEvents="none">
              <AppText variant="sm" tone="subtle">Sign here with a finger</AppText>
            </View>
          ) : null}
        </View>
      ) : (
        <Pressable style={styles.thumb} onPress={() => setStamped(s => !s)}>
          <Svg ref={svgRef} width={rs(120)} height={rs(150)} viewBox="0 0 120 150" opacity={stamped ? 1 : 0.25}>
            {[56, 46, 36, 26, 16, 7].map(rx => (
              <Ellipse key={rx} cx={60} cy={75} rx={rx} ry={rx * 1.28} stroke={ink} strokeWidth={5} fill="none" />
            ))}
          </Svg>
          <AppText variant="xs" tone="muted">
            {stamped ? 'Thumb captured' : 'Customer presses the thumb on the pad'}
          </AppText>
        </Pressable>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  pad: { borderWidth: 1.5, borderStyle: 'dashed', borderRadius: rs(12), overflow: 'hidden' },
  hint: { ...StyleSheet.absoluteFillObject, alignItems: 'center', justifyContent: 'center' },
  thumb: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: rs(6) },
});

export default SignaturePad;
