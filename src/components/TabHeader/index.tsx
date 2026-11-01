import React from 'react';
import { View } from 'react-native';
import AppText from '../AppText';
import Eyebrow from '../Eyebrow';
import { styles } from './styles';

interface Props {
  /** Small CAPS line with the crimson dash ("Microfinance (JLG)"). */
  eyebrow: string;
  title: string;
  /** Action at the right edge, e.g. a "New" button. */
  right?: React.ReactNode;
}

/** Header of a bottom-tab root: eyebrow + large title (+ action). Pass it as ScreenLayout `header`. */
const TabHeader: React.FC<Props> = ({ eyebrow, title, right }) => (
  <View style={styles.row}>
    <View style={styles.left}>
      <Eyebrow>{eyebrow}</Eyebrow>
      <AppText variant="title" numberOfLines={1}>{title}</AppText>
    </View>
    {right}
  </View>
);

export default TabHeader;
