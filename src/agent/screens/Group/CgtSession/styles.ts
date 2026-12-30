import { StyleSheet } from 'react-native';
import { responsiveSize as rs } from '../../../../common/res';
import { ThemeColorType } from '../../../../common/res/colors/theme.types';

export const getStyles = (c: ThemeColorType) =>
  StyleSheet.create({
    timerRow: { flexDirection: 'row', alignItems: 'center', gap: rs(12) },
    timerTile: {
      width: rs(40),
      height: rs(40),
      borderRadius: rs(10),
      backgroundColor: c.tone.info.bg,
      alignItems: 'center',
      justifyContent: 'center',
    },
    timerText: { flex: 1 },
    timer: { fontSize: rs(22), lineHeight: rs(26) },
    topics: { flexDirection: 'row', flexWrap: 'wrap', rowGap: rs(6) },
    topic: { width: '50%', flexDirection: 'row', alignItems: 'center', gap: rs(8), minHeight: rs(30), paddingRight: rs(8) },
    box: { width: rs(20), height: rs(20), borderRadius: rs(5), borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
    boxOn: { backgroundColor: c.ink, borderColor: c.ink },
    boxOff: { backgroundColor: c.cardColor, borderColor: c.borderInput },
    topicLabel: { flex: 1 },
    attendee: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: rs(8),
      paddingHorizontal: rs(14),
      paddingVertical: rs(6),
      minHeight: rs(52),
    },
    attendeeDivider: { borderTopWidth: 1, borderTopColor: c.borderSubtle },
    attendeeName: { flex: 1, fontWeight: '500' },
    hint: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: rs(6) },
  });
