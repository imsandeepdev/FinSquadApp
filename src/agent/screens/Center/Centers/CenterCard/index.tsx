import React from 'react';
import { View } from 'react-native';
import { AppIcon, AppText, Card, StatusChip } from '../../../../../common/components';
import { useTheme } from '../../../../../common/utils/provider/themeProvider';
import { fromApiDate } from '../../../../../reduxSaga/Helper/common/apiHelper';
import { frequencyLabel, meetingLine } from '../../../../../reduxSaga/Helper/group/groupHelper';
import { Center } from '../../../../../reduxSaga/TypeRequest/center/centerTypes';
import { LoanFrequency } from '../../../../../reduxSaga/TypeRequest/loan';
import { getStyles } from './styles';

const STATUS = {
  Active: { tone: 'success', icon: 'checkCircle' },
  Forming: { tone: 'warning', icon: 'clock' },
  Inactive: { tone: 'neutral', icon: 'xCircle' },
} as const;

interface Props {
  center: Center;
  /** Choosing for a loan: a center that meets at another frequency says so (26 would refuse it). */
  loanFrequency?: LoanFrequency;
  onPress: () => void;
}

/** One center in the list (API 22): name, code · village, status, meeting rule, groups and members. */
const CenterCard: React.FC<Props> = ({ center, loanFrequency, onPress }) => {
  const { theme: { themeColor } } = useTheme();
  const s = getStyles(themeColor);
  const status = STATUS[center.status] ?? STATUS.Forming;
  // Groups that have not passed their GRT yet.
  const waiting = (center.groupCount ?? 0) - (center.activeGroupCount ?? center.groupCount ?? 0);
  return (
    <Card onPress={onPress}>
      <View style={s.top}>
        <View style={s.tile}>
          <AppIcon name="mapPin" size={18} color={themeColor.primaryLightText} />
        </View>
        <View style={s.body}>
          <AppText variant="h2" numberOfLines={1}>{center.name}</AppText>
          <View style={s.meta}>
            <AppText variant="xs" bold style={s.code}>{center.code}</AppText>
            <AppText variant="xs" tone="muted">{`· ${center.village?.name ?? ''}`}</AppText>
          </View>
        </View>
        <StatusChip label={center.status} tone={status.tone} icon={status.icon} />
      </View>
      <AppText variant="xs" style={s.meeting}>{meetingLine(center)}</AppText>
      {center.nextMeeting?.isToday ? (
        <StatusChip label={`Meeting today · ${center.nextMeeting.time}`} tone="info" icon="calendar" size="sm" keepCase />
      ) : center.nextMeeting ? (
        // Moved off a holiday or Sunday: the chip says so in amber.
        <StatusChip
          label={`Next ${fromApiDate(center.nextMeeting.date)} · ${center.nextMeeting.time}${center.nextMeeting.movedFrom ? ' · moved' : ''}`}
          tone={center.nextMeeting.movedFrom ? 'warning' : 'neutral'}
          icon="calendar"
          size="sm"
          keepCase
        />
      ) : null}
      {loanFrequency && center.meetingFrequency !== loanFrequency ? (
        <StatusChip label={`Loan is ${frequencyLabel(loanFrequency)}: does not match`} tone="warning" icon="alert" size="sm" keepCase />
      ) : null}
      <View style={s.bottom}>
        <AppText variant="sm" tone="muted" bold style={{ flex: 1 }}>
          {`Groups ${center.groupCount ?? 0}${waiting > 0 ? ` (${waiting} waiting)` : ''} · ${center.memberCount ?? 0} members${center.farFromBranch ? ' · far from branch' : ''}`}
        </AppText>
        <AppIcon name="chevRight" size={18} color={themeColor.textSubtle} />
      </View>
    </Card>
  );
};

export default CenterCard;
