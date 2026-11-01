import React from 'react';
import { View } from 'react-native';
import { Skeleton, SkeletonList } from '../../../../../components';
import { styles } from './styles';

/** First-load placeholder under the hero: four shortcut tiles and three card outlines. */
const HomeSkeleton = () => (
  <View style={styles.wrap}>
    <View style={styles.row}>
      {[0, 1, 2, 3].map(i => (
        <View key={i} style={styles.tile}>
          <Skeleton height={88} radius={12} />
        </View>
      ))}
    </View>
    <SkeletonList count={3} avatar={false} />
  </View>
);

export default HomeSkeleton;
