import React from 'react';
import { View } from 'react-native';
import { AppIcon, AppText, Card } from '../../../../../components';
import { useTheme } from '../../../../../utils/provider/themeProvider';
import { formatINR } from '../../../../../utils/format';
import { Scheme } from '../types';
import { getStyles } from './styles';

interface Props {
  scheme: Scheme;
  selected: boolean;
  onPress: () => void;
}

const thousands = (n: number) => `${formatINR(n / 1000)}K`;

/** Loan scheme tile with a radio: "Income Generation · ₹10K–₹50K · 12–24 mo". */
const SchemeCard: React.FC<Props> = ({ scheme, selected, onPress }) => {
  const { theme: { themeColor } } = useTheme();
  const s = getStyles(themeColor);
  const tenures = `${scheme.tenures[0]}–${scheme.tenures[scheme.tenures.length - 1]} mo`;
  return (
    <Card variant={selected ? 'selected' : 'default'} padded={12} onPress={onPress} style={s.card}>
      <View style={s.top}>
        <View style={[s.tile, selected && s.tileOn]}>
          <AppIcon name={scheme.icon} size={18} color={selected ? themeColor.cardColor : themeColor.primaryText} />
        </View>
        <View style={[s.radio, selected && s.radioOn]}>{selected ? <View style={s.dot} /> : null}</View>
      </View>
      <View>
        <AppText variant="body" bold numberOfLines={1}>{scheme.name}</AppText>
        <AppText variant="xs" tone="muted" numberOfLines={1}>
          {`${thousands(scheme.min)}–${thousands(scheme.max)} · ${tenures}`}
        </AppText>
      </View>
    </Card>
  );
};

export default SchemeCard;
