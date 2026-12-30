import React from 'react';
import { View } from 'react-native';
import { AppIcon, AppText, Card } from '../../../../../common/components';
import { useTheme } from '../../../../../common/utils/provider/themeProvider';
import { styles } from './styles';

export interface JourneyItem {
  label: string;
  id: string;
  sub: string;
  current?: boolean;
}

/** Customer > Application > Group > Loan: where this customer is on the way to a disbursed loan. */
const JourneyChain: React.FC<{ items: JourneyItem[] }> = ({ items }) => {
  const { theme: { themeColor: c } } = useTheme();
  return (
    <View style={styles.row}>
      {items.map((it, i) => (
        <React.Fragment key={it.label}>
          {i > 0 ? <AppIcon name="chevRight" size={14} color={c.textSubtle} /> : null}
          <Card variant={it.current ? 'selected' : 'dashed'} padded={8} style={styles.item}>
            <AppText variant="caps" tone="muted" numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>{it.label}</AppText>
            <AppText variant="sm" bold tone={it.current ? 'default' : 'muted'} num numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>{it.id}</AppText>
            <View style={styles.sub}>
              {it.current ? <AppIcon name="activity" size={14} color={c.tone.info.fg} /> : null}
              <AppText variant="xs" tone={it.current ? 'info' : 'muted'} bold={it.current} numberOfLines={1}>{it.sub}</AppText>
            </View>
          </Card>
        </React.Fragment>
      ))}
    </View>
  );
};

export default JourneyChain;
