import React from 'react';
import { Pressable, View } from 'react-native';
import { AppText, Card, StatusChip } from '../../../../../components';
import { useTheme } from '../../../../../utils/provider/themeProvider';
import { Center } from '../../../../../reduxSaga/TypeRequest/center/centerTypes';
import SectionHead from '../SectionHead';
import { groupsAndMembers } from '../view';
import { getStyles } from './styles';

interface Props {
  meetings: { center: Center; passed: boolean }[];
  onSelect: (center: Center) => void;
}

/** Today's center meetings as a timeline. */
const ScheduleCard: React.FC<Props> = ({ meetings, onSelect }) => {
  const { theme: { themeColor } } = useTheme();
  const styles = getStyles(themeColor);
  return (
    <View style={styles.wrap}>
      <SectionHead title="Today’s schedule" right={`${meetings.length} ${meetings.length === 1 ? 'meeting' : 'meetings'}`} />
      <Card padded={false}>
        {meetings.length > 1 ? <View style={styles.line} pointerEvents="none" /> : null}
        {meetings.length ? null : <AppText variant="sm" tone="muted" style={styles.empty}>No center meeting today.</AppText>}
        {meetings.map(({ center, passed }) => (
          <Pressable key={center.id} style={styles.row} accessibilityRole="button" onPress={() => onSelect(center)}>
            <AppText variant="sm" bold num style={styles.time}>{center.nextMeeting!.time}</AppText>
            <View style={[styles.node, passed ? styles.nodePassed : styles.nodeOpen]} />
            <View style={styles.body}>
              <AppText variant="body" bold numberOfLines={1}>{center.name}</AppText>
              <AppText variant="xs" tone="muted" numberOfLines={1}>{groupsAndMembers(center)}</AppText>
            </View>
            <StatusChip size="sm" label={passed ? 'Time passed' : 'Today'} tone={passed ? 'neutral' : 'info'} icon="clock" keepCase />
          </Pressable>
        ))}
      </Card>
    </View>
  );
};

export default ScheduleCard;
