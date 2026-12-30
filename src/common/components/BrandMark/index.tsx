import React from 'react';
import { Text, View } from 'react-native';
import AppText from '../AppText';
import AppIcon from '../AppIcon';
import { useTheme } from '../../utils/provider/themeProvider';
import { responsiveSize as rs } from '../../res';

/** The LoanSetu mark: white bridge glyph on a crimson rounded tile. */
export const BrandTile: React.FC<{ size?: number }> = ({ size = 44 }) => {
  const { theme: { themeColor: c } } = useTheme();
  return (
    <View
      style={{
        width: rs(size),
        height: rs(size),
        borderRadius: rs(size * 0.26),
        backgroundColor: c.appColor,
        alignItems: 'center',
        justifyContent: 'center',
        shadowColor: c.black,
        shadowOpacity: 0.25,
        shadowRadius: 6,
        shadowOffset: { width: 0, height: 3 },
      }}>
      <AppIcon name="logo" size={size * 0.56} color={c.white} strokeWidth={2} />
    </View>
  );
};

/** "LOAN" + crimson "SETU", wide-tracked. `inverse` = white text for graphite backgrounds. */
export const Wordmark: React.FC<{ size?: number; inverse?: boolean }> = ({ size = 22, inverse }) => {
  const { theme: { themeColor: c } } = useTheme();
  return (
    <AppText
      accessibilityLabel="LoanSetu"
      style={{ fontSize: rs(size), lineHeight: rs(size * 1.25), fontWeight: '700', letterSpacing: size * 0.2, color: inverse ? c.white : c.primaryText }}>
      LOAN<Text style={{ color: c.appColor }}>SETU</Text>
    </AppText>
  );
};
