import React from 'react';
import { View } from 'react-native';
import { AppIcon, AppText, IconName, SuccessBurst } from '../../../../common/components';
import { useTheme } from '../../../../common/utils/provider/themeProvider';
import { getStyles } from './styles';

interface Props {
  icon: IconName;
  title: string;
  subtitle: string;
  /** A real success moment: the ring and icon give way to the animated SuccessBurst. */
  burst?: boolean;
}

/** Green ring + icon + headline: "Meeting closed", "Up to ₹75,000". */
const ResultHero: React.FC<Props> = ({ icon, title, subtitle, burst }) => {
  const { theme: { themeColor: c } } = useTheme();
  const s = getStyles(c);
  return (
    <View style={s.wrap}>
      {burst ? (
        <SuccessBurst size={64} />
      ) : (
        <View style={s.halo}>
          <View style={s.ring}>
            <AppIcon name={icon} size={36} color={c.tone.success.fg} strokeWidth={2.1} />
          </View>
        </View>
      )}
      <AppText variant="title" align="center" style={s.title}>{title}</AppText>
      <AppText variant="sm" tone="muted" align="center">{subtitle}</AppText>
    </View>
  );
};

export default ResultHero;
