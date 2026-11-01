import React from 'react';
import { View } from 'react-native';
import AppText from '../AppText';
import { useTheme } from '../../utils/provider/themeProvider';
import { getStyles } from './styles';

/** Small grey count pill next to a section title or menu row ("Needs attention 2"). */
const CountBadge: React.FC<{ value: number | string }> = ({ value }) => {
  const { theme: { themeColor } } = useTheme();
  const s = getStyles(themeColor);
  return (
    <View style={s.box}>
      <AppText variant="caption" bold num style={s.text}>{value}</AppText>
    </View>
  );
};

export default CountBadge;
