import React from 'react';
import { Pressable, View } from 'react-native';
import { AppIcon, AppText, Card, StatusChip } from '../../../../../components';
import { useTheme } from '../../../../../utils/provider/themeProvider';
import { MeetingRow, MEETINGS } from '../../../Repayment/Collect/const';
import SectionHead from '../SectionHead';
import { getStyles } from './styles';

/** Today's meetings as a timeline (same three as the Collect tab): done ones tick, the open one is ringed. */
const ScheduleCard: React.FC<{ onSelect: (m: MeetingRow) => void }> = ({ onSelect }) => {
  const { theme: { themeColor } } = useTheme();
  const styles = getStyles(themeColor);
  return (
    <View style={styles.wrap}>
      <SectionHead title="Today’s schedule" right={`${MEETINGS.length} meetings`} />
      <Card padded={false}>
        <View style={styles.line} pointerEvents="none" />
        {MEETINGS.map(m => (
          <Pressable key={m.center} style={styles.row} accessibilityRole="button" onPress={() => onSelect(m)}>
            <AppText variant="sm" bold num style={styles.time}>{m.time}</AppText>
            <View style={[styles.node, m.open ? styles.nodeOpen : styles.nodeDone]}>
              {m.open ? null : <AppIcon name="check" size={12} color={themeColor.white} strokeWidth={3} />}
            </View>
            <View style={styles.body}>
              <AppText variant="body" bold numberOfLines={1}>{m.center}</AppText>
              <AppText variant="xs" tone="muted" numberOfLines={1}>{m.detail}</AppText>
            </View>
            <StatusChip size="sm" {...m.chip} />
          </Pressable>
        ))}
      </Card>
    </View>
  );
};

export default ScheduleCard;
