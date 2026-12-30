import React from 'react';
import { View } from 'react-native';
import { AppText } from '../../../../../common/components';
import { useTheme } from '../../../../../common/utils/provider/themeProvider';
import { TOTAL_STAGES } from '../../../const';
import { getStyles } from './styles';

interface Props {
  start: number;
  skipped: number[];
}

/** Like the kit StageStrip, but stages a repeat loan skips are outlined and the loan starts at `start`. */
const SkipStrip: React.FC<Props> = ({ start, skipped }) => {
  const { theme: { themeColor } } = useTheme();
  const s = getStyles(themeColor);
  return (
    <View style={s.row}>
      <View style={s.bars}>
        {Array.from({ length: TOTAL_STAGES }, (_, i) => i + 1).map(n => {
          const bar = <View style={[s.seg, n === start && s.current, skipped.includes(n) && s.skipped]} />;
          return n === start ? (
            <View key={n} style={s.halo}>{bar}</View>
          ) : (
            <View key={n} style={s.slot}>{bar}</View>
          );
        })}
      </View>
      <AppText variant="xs" tone="muted">starts at <AppText variant="xs" bold>{String(start).padStart(2, '0')}</AppText></AppText>
    </View>
  );
};

export default SkipStrip;
