import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Svg, { Polygon, Rect } from 'react-native-svg';
import AppText from '../AppText';
import AppIcon from '../AppIcon';
import StatusChip from '../StatusChip';
import { useTheme } from '../../utils/provider/themeProvider';
import { responsiveSize as rs } from '../../res';

interface Props {
  /** Bar at the bottom of a captured photo ("House", "Customer"). */
  label: string;
  captured?: boolean;
  onPress?: () => void;
  height?: number;
  /** Tone chip over the photo, e.g. "Geo-tagged". */
  badge?: string;
  /** Show an amber outline (blurred / needs re-check). */
  flagged?: boolean;
  /** Empty-state text. */
  emptyLabel?: string;
}

/** Camera placeholder: a captured (mock) photo with a caption bar, or a dashed "take photo" slot. */
const PhotoTile: React.FC<Props> = ({ label, captured, onPress, height = 110, badge, flagged, emptyLabel = 'Take photo' }) => {
  const { theme: { themeColor: c } } = useTheme();
  return (
    <Pressable
      onPress={onPress}
      style={[
        styles.box,
        { height: rs(height), borderColor: flagged ? c.tone.warning.solid : captured ? c.borderColor : c.borderStrong, borderStyle: captured ? 'solid' : 'dashed', backgroundColor: c.surface2 },
        flagged && { borderWidth: 2 },
      ]}>
      {captured ? (
        <>
          <Svg style={StyleSheet.absoluteFill} viewBox="0 0 100 60" preserveAspectRatio="none">
            <Rect width="100" height="60" fill={c.surface3} />
            <Polygon points="0,60 100,22 100,60" fill={c.borderStrong} />
          </Svg>
          {badge ? (
            <View style={styles.badge}>
              <StatusChip label={badge} tone="success" icon="mapPin" size="sm" />
            </View>
          ) : null}
          <View style={[styles.bar, { backgroundColor: 'rgba(17,19,23,0.85)' }]}>
            <AppText variant="caption" bold style={{ color: '#FFFFFF' }}>{label}</AppText>
          </View>
        </>
      ) : (
        <View style={styles.empty}>
          <AppIcon name="camera" size={24} color={c.textMuted} />
          <AppText variant="xs" tone="muted" bold>{emptyLabel}</AppText>
        </View>
      )}
    </Pressable>
  );
};

const styles = StyleSheet.create({
  box: { flex: 1, borderWidth: 1, borderRadius: rs(10), overflow: 'hidden' },
  bar: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: rs(8), paddingVertical: rs(4) },
  badge: { position: 'absolute', top: rs(6), left: rs(6) },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: rs(4) },
});

export default PhotoTile;
