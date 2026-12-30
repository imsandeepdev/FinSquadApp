import React, { useState } from 'react';
import { View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { ActionBar, AppIcon, AppText, Card, KeyValueList, NextStepCard, ScreenLayout, StatusChip } from '../../../../../common/components';
import { MFI_ROUTES } from '../../../../../common/utils/const';
import { useTheme } from '../../../../../common/utils/provider/themeProvider';
import { BRANCH_MANAGER } from '../../../mock';
import { stageProps, STEP } from '../../../const';
import { stepLine } from '../../const';
import AddMembers from '../../AddMembers';
import MemberRow from '../../MemberRow';
import { ATTEMPTS_LEFT, DEFAULT_FAIL_REASON, MIN_PASSING } from '../const';
import { GrtGroup } from '../types';
import { getStyles } from './styles';

interface Props {
  group: GrtGroup;
  /** Pass (true) / fail (false) per member, in the group's member order. */
  results: boolean[];
}

// ponytail: the demo clock is the GRT day, so the re-GRT date never arrives; compare with the real date once there is one.
const REGRT_OPEN = false;

/** "GRT not passed" view (mockup 155): reasons per failed member and the re-GRT date. */
const GrtResult: React.FC<Props> = ({ group, results }) => {
  const navigation = useNavigation<any>();
  const { theme: { themeColor } } = useTheme();
  const s = getStyles(themeColor);
  const [adding, setAdding] = useState(false);
  const passCount = results.filter(Boolean).length;

  return (
    <ScreenLayout
      title={`GRT · ${group.name}`}
      subtitle={stepLine(group.centre)}
      stage={stageProps(STEP.group)}
      footer={
        <ActionBar
          hint={`Re-GRT opens ${group.reGrtFrom.replace(/ \d{4}$/, '')}`}
          actions={[
            { label: 'Add members', onPress: () => setAdding(true) },
            { label: 'Request re-GRT', disabled: !REGRT_OPEN, onPress: () => navigation.navigate(MFI_ROUTES.GRT_REQUEST) },
          ]}
        />
      }>
      <NextStepCard
        state="waiting"
        who={`Re-GRT ${group.reGrtFrom.replace(/ \d{4}$/, '')}`}
        title="Wait for the re-test date"
        description="Retrain the group or add members now. You can ask for a new Group Recognition Test (GRT) when the date opens."
      />
      <View style={s.hero}>
        <View style={s.halo}>
          <View style={s.ring}>
            <AppIcon name="xOct" size={36} color={themeColor.tone.danger.fg} strokeWidth={2} />
          </View>
        </View>
        <AppText variant="title" align="center" style={s.title}>GRT not passed</AppText>
        <AppText variant="sm" tone="muted" align="center">
          {`${group.date} · ${BRANCH_MANAGER.name} (BM) · ${passCount} of ${results.length} passed, ${MIN_PASSING} needed`}
        </AppText>
      </View>

      <Card padded={false}>
        {group.members.map((m, i) => (
          <MemberRow
            key={m.name}
            name={m.name}
            divider={i > 0}
            subtitle={
              results[i] ? undefined : (
                <AppText variant="xs" tone="danger">{m.failReason ?? DEFAULT_FAIL_REASON}</AppText>
              )
            }
            right={
              results[i] ? (
                <StatusChip label="Pass" tone="success" icon="check" />
              ) : (
                <StatusChip label="Fail" tone="danger" icon="xOct" />
              )
            }
          />
        ))}
      </Card>

      <Card>
        <KeyValueList
          items={[
            { label: 'Re-GRT from', value: group.reGrtFrom, bold: true },
            { label: 'Attempts left', value: ATTEMPTS_LEFT },
            { label: 'Before re-GRT', value: 'Retrain or add members' },
          ]}
        />
      </Card>

      <AddMembers visible={adding} onClose={() => setAdding(false)} groupName={group.name} memberCount={passCount} />
    </ScreenLayout>
  );
};

export default GrtResult;
