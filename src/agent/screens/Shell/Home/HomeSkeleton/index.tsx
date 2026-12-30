import React from 'react';
import { View } from 'react-native';
import { Skeleton, SkeletonList } from '../../../../../common/components';
import { styles } from './styles';

/** First-load placeholder under the hero: the shortcut tiles and three card outlines. */
const HomeSkeleton = () => (
  <View style={styles.wrap}>
    <View style={styles.row}>
      {[0, 1, 2, 3, 4].map(i => (
        <View key={i} style={styles.tile}>
          <Skeleton height={96} radius={16} />
        </View>
      ))}
    </View>
    <SkeletonList count={3} avatar={false} />
  </View>
);

export default HomeSkeleton;
