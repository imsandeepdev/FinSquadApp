import React from 'react';
import { StyleSheet, View } from 'react-native';
import AppText from '../AppText';
import { useTheme } from '../../utils/provider/themeProvider';
import { initialsOf } from '../../utils/format';
import { responsiveSize as rs } from '../../res';

interface Props {
  name: string;
  size?: number;
  /** 'chrome' = translucent, for the graphite Home header. */
  chrome?: boolean;
}

/** Neutral initials circle (avatars carry no colour meaning). */
const Avatar: React.FC<Props> = ({ name, size = 44, chrome }) => {
  const { theme: { themeColor: c } } = useTheme();
  const px = rs(size);
  return (
    <View
      style={[
        styles.box,
        { width: px, height: px, borderRadius: px / 2, backgroundColor: chrome ? 'rgba(255,255,255,0.12)' : c.surface3, borderColor: chrome ? 'rgba(255,255,255,0.2)' : c.borderColor },
      ]}>
      <AppText variant="sm" bold style={{ color: chrome ? c.white : c.primaryLightText, fontSize: px * 0.34 }}>
        {initialsOf(name)}
      </AppText>
    </View>
  );
};

const styles = StyleSheet.create({ box: { alignItems: 'center', justifyContent: 'center', borderWidth: 1 } });

export default Avatar;
