import React from 'react';
import { View } from 'react-native';
import { AppIcon, AppText, AvatarStack, Card, StatusChip } from '../../../../../components';
import { useTheme } from '../../../../../utils/provider/themeProvider';
import { CenterInfo } from '../../../mock';
import { useCreatedGroups } from '../../../Group/groupStore';
import { centerStats } from '../../const';
import { memberNames } from '../const';
import { getStyles } from './styles';

const STATUS = {
  Active: { tone: 'success', icon: 'checkCircle', dashed: false },
  Forming: { tone: 'warning', icon: 'clock', dashed: false },
  'Pending sync': { tone: 'neutral', icon: 'dashed', dashed: true },
} as const;

/** One center in the list: name, code · village, status, meeting rule, groups (active and waiting for approval) and members. */
const CenterCard: React.FC<{ center: CenterInfo; onPress: () => void }> = ({ center, onPress }) => {
  const { theme: { themeColor } } = useTheme();
  const s = getStyles(themeColor);
  const status = STATUS[center.status];
  const st = centerStats(center, useCreatedGroups());
  const groups = `Groups ${st.active} active${st.waiting ? ` · ${st.waiting} waiting` : ''} · target ${st.target}${st.active > st.target ? ' · over target' : ''}`;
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
            <AppText variant="xs" tone="muted">{`· ${center.village}`}</AppText>
          </View>
        </View>
        <StatusChip label={center.status} tone={status.tone} icon={status.icon} dashed={status.dashed} />
      </View>
      <AppText variant="xs" style={s.meeting}>{center.meeting}</AppText>
      <View style={s.bottom}>
        <AppText variant="sm" tone="muted" bold style={{ flex: 1 }}>
          {`${groups} · ${st.members ? `${st.members} members` : 'draft'}`}
        </AppText>
        {st.members ? <AvatarStack names={memberNames({ ...center, members: st.members })} max={3} size={26} /> : null}
        <AppIcon name="chevRight" size={18} color={themeColor.textSubtle} />
      </View>
    </Card>
  );
};

export default CenterCard;
