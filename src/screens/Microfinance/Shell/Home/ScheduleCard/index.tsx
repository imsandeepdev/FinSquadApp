import React from 'react';
import { Pressable, View } from 'react-native';
import { AppText, Card, StatusChip } from '../../../../../components';
import { useTheme } from '../../../../../utils/provider/themeProvider';
import { formatMoney } from '../../../../../utils/format';
import { TodayMeeting } from '../../../../../reduxSaga/TypeRequest/collect';
import { MEETING_CHIP } from '../../../Repayment/Collect/const';
import SectionHead from '../SectionHead';
import { getStyles } from './styles';

interface Props {
  /** 74 `meetings.today`, as 69. */
  meetings: TodayMeeting[];
  onSelect: (centerId: number) => void;
}

/** Today's center meetings as a timeline: time, members, paid of loans, collected of due, Scheduled / Started / Closed. */
const ScheduleCard: React.FC<Props> = ({ meetings, onSelect }) => {
  const { theme: { themeColor } } = useTheme();
  const styles = getStyles(themeColor);
  const sorted = [...meetings].sort((a, b) => a.time.localeCompare(b.time));
  return (
    <View style={styles.wrap}>
      <SectionHead title="Today’s schedule" right={`${meetings.length} ${meetings.length === 1 ? 'meeting' : 'meetings'}`} />
      <Card padded={false}>
        {sorted.length > 1 ? <View style={styles.line} pointerEvents="none" /> : null}
        {sorted.length ? null : <AppText variant="sm" tone="muted" style={styles.empty}>No center meeting today.</AppText>}
        {sorted.map(m => (
          <Pressable key={m.centerId} style={styles.row} accessibilityRole="button" onPress={() => onSelect(m.centerId)}>
            <AppText variant="sm" bold num style={styles.time}>{m.time}</AppText>
            <View style={[styles.node, m.status === 'CLOSED' ? styles.nodePassed : styles.nodeOpen]} />
            <View style={styles.body}>
              <AppText variant="body" bold numberOfLines={1}>{m.name}</AppText>
              <AppText variant="xs" tone="muted" num numberOfLines={1}>{`${m.members} members · ${m.paid} of ${m.loans} paid · ${formatMoney(m.collected)} of ${formatMoney(m.due)}`}</AppText>
            </View>
            <StatusChip size="sm" keepCase {...MEETING_CHIP[m.status]} />
          </Pressable>
        ))}
      </Card>
    </View>
  );
};

export default ScheduleCard;
