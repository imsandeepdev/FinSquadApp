import React from 'react';
import { StyleSheet, View } from 'react-native';
import AppText from '../AppText';
import { useTheme } from '../../utils/provider/themeProvider';
import { initialsOf } from '../../utils/format';
import { responsiveSize as rs } from '../../res';

interface Props {
  name: string;
  size?: number;
  /** 'chrome' = the signed-in officer on the graphite Home header: brand red. */
  chrome?: boolean;
}

/** Neutral initials circle (avatars carry no colour meaning, except the officer's own `chrome` one). */
const Avatar: React.FC<Props> = ({ name, size = 44, chrome }) => {
  const { theme: { themeColor: c } } = useTheme();
  const px = rs(size);
  return (
    <View
      style={[
        styles.box,
        { width: px, height: px, borderRadius: px / 2, backgroundColor: chrome ? c.appColor : c.surface3, borderColor: chrome ? c.appColor : c.borderColor },
      ]}>
      <AppText variant="sm" bold style={{ color: chrome ? c.white : c.primaryLightText, fontSize: px * 0.34 }}>
        {initialsOf(name)}
      </AppText>
    </View>
  );
};

const styles = StyleSheet.create({ box: { alignItems: 'center', justifyContent: 'center', borderWidth: 1 } });

export default Avatar;
