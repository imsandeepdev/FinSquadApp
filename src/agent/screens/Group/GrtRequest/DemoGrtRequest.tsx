import React, { useState } from 'react';
import { View } from 'react-native';
import { CommonActions, useNavigation, useRoute } from '@react-navigation/native';
import {
  ActionBar, AppDatePicker, AppDropdown, AppIcon, AppText, AppTextInput, Card, NextStepCard, ScreenLayout, SectionCard,
} from '../../../../common/components';
import { MFI_ROUTES } from '../../../../common/utils/const';
import { useDiscardGuard } from '../../../../common/utils/hooks/useDiscardGuard';
import { useTheme } from '../../../../common/utils/provider/themeProvider';
import { useToast } from '../../../../common/utils/provider/toastProvider';
import { BRANCH_MANAGER } from '../../mock';
import { stageProps, STEP } from '../../const';
import { useDirty } from '../../Onboarding/hooks';
import { CGT_SESSIONS, GRT_TIMES, GRT_WINDOW, GROUPS, groupKey, stepLine } from '../const';
import { SetupFacts, notReadyReason } from '../GroupSetupSteps/const';
import { createdFacts, getCreatedGroup, requestGrt, useCreatedGroups, useVerifications } from '../groupStore';
import IconLine from '../IconLine';
import Steps from './Steps';
import { PROPOSED, READY_CHECKS, STEPS, WINDOW_HINT, readyChecks } from './const';
import { styles as s } from './styles';

/**
 * Route param `group` ('laxmi' default | 'durga' | the id of a group made on the phone). A group made on the phone can be sent
 * to the Branch Manager only when every member is verified, the pledge is signed and CGT 3 of 3 is done: otherwise the button
 * is disabled and the hint says what is left.
 */
const GrtRequestScreen = () => {
  const navigation = useNavigation<any>();
  const param = useRoute<any>().params?.group;
  useCreatedGroups();
  useVerifications();
  const made = getCreatedGroup(param);
  const group = made ?? GROUPS[groupKey(param)];
  const facts: SetupFacts | undefined = made && createdFacts(made);
  const gate = facts && notReadyReason(facts);
  const { theme: { themeColor } } = useTheme();
  const [date, setDate] = useState(PROPOSED.date);
  const [time, setTime] = useState(PROPOSED.time);
  const [note, setNote] = useState(PROPOSED.note);
  const toast = useToast();
  const { allowLeave } = useDiscardGuard(useDirty({ date, time, note }));

  const request = () => {
    allowLeave();
    toast.show('GRT requested · the Branch Manager will confirm');
    if (made) {
      requestGrt(made.id, date, time);
      navigation.replace(MFI_ROUTES.GRT_REQUESTS, { group: made.id });
      return;
    }
    // The group screen below this one now shows the request as made.
    const groupRoute = navigation.getState().routes.find((r: { name: string }) => r.name === MFI_ROUTES.GROUP);
    if (groupRoute) navigation.dispatch({ ...CommonActions.setParams({ grt: 'requested' }), source: groupRoute.key });
    navigation.replace(MFI_ROUTES.GRT_REQUESTS);
  };

  return (
    <ScreenLayout
      title="Request GRT"
      subtitle={stepLine(group.name)}
      stage={stageProps(STEP.group)}
      footer={
        <ActionBar
          next="GRT requests · Branch Manager view"
          hint={gate ?? `Needs internet · ${BRANCH_MANAGER.name} (BM) confirms the slot`}
          actions={[{ label: 'Request GRT', icon: 'send', disabled: !!gate, onPress: request }]}
        />
      }>
      <NextStepCard
        title={gate ? 'Not ready for the group test yet' : 'Ask for a group test (GRT) slot'}
        description={gate ?? 'GRT = Group Recognition Test. Pick the day and time you prefer; the Branch Manager confirms it.'}
      />
      <Card>
        <Steps steps={facts ? Array.from({ length: CGT_SESSIONS }, (_, i) => ({ label: `CGT ${i + 1}`, done: i < facts.cgtDone })).concat({ label: 'GRT', done: false }) : STEPS} />
      </Card>

      <SectionCard title="Ready for GRT" icon="checkCircle" titleStyle="bold">
        {(facts ? readyChecks(facts) : READY_CHECKS.map(label => ({ label, ok: true }))).map(c => (
          <IconLine key={c.label} label={c.label} icon={c.ok ? 'check' : 'alert'} tone={c.ok ? 'success' : 'warning'} />
        ))}
      </SectionCard>

      <View style={s.fields}>
        <View style={s.field}>
          <AppDatePicker title="Proposed date" value={date} onChange={setDate} minDate={GRT_WINDOW.min} maxDate={GRT_WINDOW.max} />
        </View>
        <View style={s.field}>
          <AppDropdown title="Time" value={time} options={GRT_TIMES} onSelect={setTime} />
        </View>
      </View>
      <AppText variant="xs" tone="muted" style={s.window}>{WINDOW_HINT}</AppText>

      <AppTextInput title="Notes for the Branch Manager" optional multiline value={note} onChangeText={setNote} />

      <View style={s.rule}>
        <AppIcon name="shield" size={16} color={themeColor.textMuted} />
        <AppText variant="caption" tone="muted" style={s.ruleText}>
          GRT is run by the Branch Manager — never the officer who ran CGT.
        </AppText>
      </View>
    </ScreenLayout>
  );
};

export default GrtRequestScreen;
