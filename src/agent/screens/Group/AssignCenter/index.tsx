import React, { useState } from 'react';
import { View } from 'react-native';
import { AppButton, AppIcon, AppText, BottomSheet, Card, StatusChip, SuccessBurst } from '../../../../common/components';
import { useTheme } from '../../../../common/utils/provider/themeProvider';
import { useCelebrate } from '../../Onboarding/hooks';
import { useCreatedGroups } from '../groupStore';
import { centerOptions } from './const';
import { getStyles } from './styles';

interface Props {
  visible: boolean;
  onClose: () => void;
  groupName: string;
  memberCount: number;
  /** Called with the chosen center's code once the group is assigned. */
  onAssign: (centerCode: string, centerName: string) => void;
}

/** Step 8: pick the center an approved group will meet in. Full centers are greyed and say why. */
const AssignCenter: React.FC<Props> = ({ visible, onClose, groupName, memberCount, onAssign }) => {
  const { theme: { themeColor } } = useTheme();
  const s = getStyles(themeColor);
  const created = useCreatedGroups();
  const [code, setCode] = useState<string>();
  const { celebrating, celebrate } = useCelebrate();
  const options = centerOptions(created);
  const chosen = options.find(o => o.code === code);

  const assign = () => {
    if (!chosen) return;
    celebrate(() => {
      onAssign(chosen.code, chosen.name);
      onClose();
    });
  };

  return (
    <BottomSheet
      visible={visible}
      onClose={onClose}
      title="Assign to a center"
      meta={`${groupName} · ${memberCount} members`}
      footer={
        celebrating ? undefined : (
          <AppButton variant="primary" size="lg" icon="mapPin" title={chosen ? `Assign to ${chosen.name}` : 'Choose a center'} disabled={!chosen} onPress={assign} />
        )
      }>
      {celebrating ? (
        <View style={s.done}>
          <SuccessBurst />
          <AppText variant="h">{`${groupName} is active`}</AppText>
        </View>
      ) : (
        <>
          <View style={s.note}>
            <AppIcon name="info" size={16} color={themeColor.textMuted} />
            <AppText variant="xs" tone="muted" style={s.noteText}>The Branch Manager approved this group. It meets in the center you pick, on that center’s meeting day.</AppText>
          </View>
          {options.map(o => (
            <Card key={o.code} variant={o.code === code ? 'selected' : 'default'} onPress={o.blocked ? undefined : () => setCode(o.code)} style={[s.card, o.blocked && s.blocked]}>
              <View style={s.head}>
                <AppText variant="h2" numberOfLines={1} style={s.name}>{o.name}</AppText>
                {o.code === code ? <AppIcon name="checkCircle" size={20} color={themeColor.primaryLightText} /> : null}
              </View>
              <AppText variant="xs" tone="muted">{o.meeting}</AppText>
              <View style={s.chips}>
                <StatusChip label={`${o.active} of ${o.target} groups`} tone="info" icon="users" size="sm" keepCase />
                <StatusChip label={`${o.members} members`} size="sm" keepCase />
                {o.blocked ? (
                  <StatusChip label={o.blocked} tone="danger" icon="ban" size="sm" keepCase />
                ) : (
                  <StatusChip label={o.km < 1 ? 'Within 1 km of the group' : `${o.km} km from the group`} tone={o.km < 1 ? 'success' : 'warning'} icon="mapPin" size="sm" keepCase />
                )}
              </View>
            </Card>
          ))}
        </>
      )}
    </BottomSheet>
  );
};

export default AssignCenter;
