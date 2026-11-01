import React from 'react';
import { View } from 'react-native';
import { AppText, ListCard, StatusChip } from '../../../../../components';
import SectionHead from '../SectionHead';
import { ACTIVITY, Activity } from '../const';
import { styles } from './styles';

interface Props {
  offline: boolean;
  onSelect: (a: Activity) => void;
  onSeeAll: () => void;
}

/** Recent activity: the last things the officer did, newest first. Offline, unsynced ones say so. */
const ActivityFeed: React.FC<Props> = ({ offline, onSelect, onSeeAll }) => (
  <View style={styles.wrap}>
    <SectionHead title="Recent activity" right="See all" onRight={onSeeAll} />
    <ListCard
      items={ACTIVITY.map(a => ({
        title: a.title,
        subtitle: a.sub,
        icon: a.icon,
        tone: a.tone,
        right:
          offline && a.unsynced ? (
            <StatusChip tone="warning" dashed size="sm" label="Not synced" />
          ) : (
            <AppText variant="caption" tone="muted" num>{a.time}</AppText>
          ),
        onPress: () => onSelect(a),
      }))}
    />
  </View>
);

export default ActivityFeed;
