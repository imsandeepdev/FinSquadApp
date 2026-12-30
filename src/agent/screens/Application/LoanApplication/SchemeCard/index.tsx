import React from 'react';
import { View } from 'react-native';
import { AppIcon, AppText, Card } from '../../../../../common/components';
import { useTheme } from '../../../../../common/utils/provider/themeProvider';
import { formatINR } from '../../../../../common/utils/format';
import { schemeClosed } from '../../../../../reduxSaga/Helper/loan/loanHelper';
import { Scheme } from '../../../../../reduxSaga/TypeRequest/loan';
import { SCHEME_ICON } from '../const';
import { getStyles } from './styles';

interface Props {
  scheme: Scheme;
  selected: boolean;
  onPress: () => void;
}

const thousands = (n: number) => `${formatINR(n / 1000)}K`;

/** Loan scheme tile with a radio: "Income Generation · ₹10K–₹50K · 12–24 mo". A closed one says why and cannot be chosen. */
const SchemeCard: React.FC<Props> = ({ scheme, selected, onPress }) => {
  const { theme: { themeColor } } = useTheme();
  const s = getStyles(themeColor);
  const closed = schemeClosed(scheme);
  const tenures = `${scheme.tenures[0]}–${scheme.tenures[scheme.tenures.length - 1]} mo`;
  return (
    <Card variant={selected ? 'selected' : 'default'} padded={12} onPress={closed ? undefined : onPress} style={[s.card, !!closed && s.closed]}>
      <View style={s.top}>
        <View style={[s.tile, selected && s.tileOn]}>
          <AppIcon name={SCHEME_ICON[scheme.code] ?? 'file'} size={18} color={selected ? themeColor.cardColor : themeColor.primaryText} />
        </View>
        <View style={[s.radio, selected && s.radioOn]}>{selected ? <View style={s.dot} /> : null}</View>
      </View>
      <View>
        <AppText variant="body" bold numberOfLines={1}>{scheme.name}</AppText>
        <AppText variant="xs" tone={closed ? 'warning' : 'muted'} numberOfLines={1}>
          {closed ?? `${thousands(scheme.minAmount)}–${thousands(scheme.eligibleAmount)} · ${tenures}`}
        </AppText>
      </View>
    </Card>
  );
};

export default SchemeCard;
