import React from 'react';
import { Pressable, View } from 'react-native';
import { AnimatedNumber, AppText } from '../../../../../components';
import { useTheme } from '../../../../../utils/provider/themeProvider';
import { getStyles } from './styles';

interface Stat {
  label: string;
  value: number;
  amber?: boolean;
}

interface Props {
  items: Stat[];
  onPress: (index: number) => void;
}

/** 2 x 2 count tiles inside the graphite header. */
const HeroStats: React.FC<Props> = ({ items, onPress }) => {
  const { theme: { themeColor } } = useTheme();
  const styles = getStyles(themeColor);
  return (
    <View style={styles.grid}>
      {items.map((s, i) => (
        <Pressable
          key={s.label}
          onPress={() => onPress(i)}
          accessibilityRole="button"
          accessibilityLabel={`${s.label}: ${s.value}`}
          style={[styles.cell, i % 2 === 1 && styles.right, i > 1 && styles.lower]}>
          <AppText variant="caps" numberOfLines={1} adjustsFontSizeToFit style={[styles.label, s.amber && styles.amber]}>
            {s.label}
          </AppText>
          <AnimatedNumber num value={s.value} style={styles.value} />
        </Pressable>
      ))}
    </View>
  );
};

export default HeroStats;
