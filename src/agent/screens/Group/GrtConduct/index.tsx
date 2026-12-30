import React, { useState } from 'react';
import { View } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import {
  ActionBar, AnimatedNumber, AppText, AppTextInput, NextStepCard, ScreenLayout, SectionCard, SegmentedControl, StatusChip, SuccessBurst,
} from '../../../../common/components';
import { MFI_ROUTES } from '../../../../common/utils/const';
import { useTheme } from '../../../../common/utils/provider/themeProvider';
import { useToast } from '../../../../common/utils/provider/toastProvider';
import { BRANCH_MANAGER } from '../../mock';
import { stageProps, STEP } from '../../const';
import { inStack, useCelebrate } from '../../Onboarding/hooks';
import MemberRow from '../MemberRow';
import GrtResult from './GrtResult';
import { getCreatedGroup, resolveGrt } from '../groupStore';
import { DEFAULT_FAIL_REASON, GRT_GROUPS, GROUP_CHECKS, MIN_PASSING, REMARKS, YES_NO, madeGroupGrt } from './const';
import { getStyles } from './styles';

/**
 * GRT conduct (Branch Manager). Route params, both optional:
 *  - scenario: 'fail' opens Kaveri JLG-2 with 3 of 5 passing (mockup 155); default is Laxmi JLG-2 with 5 of 5.
 *  - result: true opens straight on the "GRT not passed" view (a GRT that already failed).
 *  - group: the id of a group made on the phone; its GRT result is saved to the store (a pass still needs the Branch Manager's approval).
 */
const GrtConductScreen = () => {
  const navigation = useNavigation<any>();
  const params = useRoute<any>().params ?? {};
  const { theme: { themeColor } } = useTheme();
  const s = getStyles(themeColor);
  const toast = useToast();
  const { celebrating, celebrate } = useCelebrate();
  const made = getCreatedGroup(params.group);
  const group = made ? madeGroupGrt(made) : params.scenario === 'fail' ? GRT_GROUPS.fail : GRT_GROUPS.pass;
  const [checks, setChecks] = useState(group.checks);
  const [results, setResults] = useState(group.members.map(m => m.pass));
  const [remarks, setRemarks] = useState(REMARKS);
  const [photo, setPhoto] = useState(true);
  const [submitted, setSubmitted] = useState(!!params.result);

  const passCount = results.filter(Boolean).length;
  const passes = passCount >= MIN_PASSING;
  const yesCount = checks.filter(Boolean).length;

  if (submitted && !passes) return <GrtResult group={group} results={results} />;

  // A passed GRT goes back to the application when this was opened from it, else to the Branch Manager's list.
  const fromHub = !made && inStack(navigation, MFI_ROUTES.APPLICATION_HUB);
  const submit = () => {
    if (made) resolveGrt(made.id, passes);
    return passes
      ? celebrate(() => {
          toast.show(made ? `GRT passed · ${group.name} waits for the Branch Manager’s approval` : `GRT passed · ${group.name} is ready for loan confirmation`, { tone: 'success' });
          if (fromHub) navigation.popTo(MFI_ROUTES.APPLICATION_HUB, { progress: 'ready' }, { merge: true });
          else navigation.popTo(MFI_ROUTES.GRT_REQUESTS, made ? { group: made.id } : undefined, { merge: true });
        })
      : setSubmitted(true);
  };
  const takePhoto = () => {
    setPhoto(true);
    toast.show('Group photo captured (demo)');
  };

  return (
    <>
      <ScreenLayout
        title={`GRT · ${group.name}`}
        subtitle={`${BRANCH_MANAGER.name} · Branch Manager view`}
        stage={stageProps(STEP.group)}
        footer={
          <ActionBar
            next={passes ? (fromHub ? 'Back to the application hub' : made ? 'Back to GRT requests · approve the group' : 'Back to GRT requests') : undefined}
            hint={
              <View style={s.outcome}>
                <AppText variant="sm" tone={passes ? 'default' : 'danger'} style={s.outcomeText}>
                  <AppText variant="sm" bold tone={passes ? 'default' : 'danger'}>{passes ? 'Passed' : 'Not passed'}</AppText>
                  {' · '}
                  <AnimatedNumber variant="sm" bold num tone={passes ? 'default' : 'danger'} value={passCount} />
                  {` of ${results.length} members${passes ? '' : ` (${MIN_PASSING} needed)`}`}
                </AppText>
                <StatusChip
                  label={passes ? 'Group passes' : 'Group fails'}
                  tone={passes ? 'success' : 'danger'}
                  icon={passes ? 'check' : 'xOct'}
                />
              </View>
            }
            actions={[
              { label: photo ? 'Photo ✓' : 'Take photo', icon: 'camera', onPress: takePhoto },
              { label: 'Submit GRT', disabled: !photo || celebrating, onPress: submit },
            ]}
          />
        }>
        <NextStepCard
          title={`Run the group test for ${group.name}`}
          description={`GRT = Group Recognition Test. Answer the group checks, mark each member Pass or Fail, then submit. ${MIN_PASSING} of ${results.length} must pass.`}
          progress={{ done: passCount, total: results.length, label: `${passCount} of ${results.length} members passing` }}
        />
        <SectionCard
          title="Group checks"
          icon="clipboard"
          titleStyle="bold"
          bodyStyle={s.checksBody}
          meta={
            <StatusChip
              label={`${yesCount} of ${GROUP_CHECKS.length}`}
              tone={yesCount === GROUP_CHECKS.length ? 'success' : 'warning'}
              icon="shieldCheck"
              size="sm"
            />
          }>
          {GROUP_CHECKS.map((label, i) => (
            <View key={label} style={[s.checkRow, i > 0 && s.checkDivider]}>
              <AppText variant="sm" style={s.checkLabel}>{label}</AppText>
              <View style={s.segment}>
                <SegmentedControl
                  small
                  options={YES_NO}
                  value={checks[i] ? 'yes' : 'no'}
                  onChange={v => setChecks(cur => cur.map((c, j) => (j === i ? v === 'yes' : c)))}
                />
              </View>
            </View>
          ))}
        </SectionCard>

        <AppTextInput title="Remarks" optional value={remarks} onChangeText={setRemarks} />

        <SectionCard
          title="Members"
          icon="users"
          titleStyle="bold"
          meta={`${results.length} answered`}
          flush
          footer={<AppText variant="caption" tone="muted" style={s.tapHint}>Tap a member to switch Pass / Fail</AppText>}>
          {group.members.map((m, i) => (
            <MemberRow
              key={m.name}
              name={m.name}
              divider={i > 0}
              subtitle={
                results[i] ? m.detail : <AppText variant="xs" tone="danger">{m.failReason ?? DEFAULT_FAIL_REASON}</AppText>
              }
              onPress={() => setResults(cur => cur.map((r, j) => (j === i ? !r : r)))}
              right={
                results[i] ? (
                  <StatusChip label="Pass" tone="success" icon="check" />
                ) : (
                  <StatusChip label="Fail" tone="danger" icon="xOct" />
                )
              }
            />
          ))}
        </SectionCard>
      </ScreenLayout>
      {celebrating ? (
        <View pointerEvents="none" style={s.celebrate}>
          <View style={s.celebrateCard}>
            <SuccessBurst size={72} />
            <AppText variant="h">GRT passed</AppText>
          </View>
        </View>
      ) : null}
    </>
  );
};

export default GrtConductScreen;
