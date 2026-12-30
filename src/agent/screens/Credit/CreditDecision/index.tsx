import React, { useState } from 'react';
import { View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { ActionBar, AppDropdown, AppTextInput, FieldRow, NextStepCard, ScreenLayout, SectionCard, SegmentedControl, Timeline } from '../../../../common/components';
import { useToast } from '../../../../common/utils/provider/toastProvider';
import { formatINR, formatNumber } from '../../../../common/utils/format';
import { TABS, TOTAL_STAGES, goToTab, stageProps } from '../../const';
import { CREDIT_MANAGER, PEOPLE } from '../../mock';
import RoleTag from '../RoleTag';
import { APPLIED, CONDITION, DECISIONS, Decision, INITIAL, REASONS, RISK_GRADES, TRAIL } from './const';
import { styles } from './styles';

/** Stage 7 · the Credit Manager's decision (174): approve with a sanction, send back, or reject. */
const CreditDecisionScreen = () => {
  const navigation = useNavigation<any>();
  const toast = useToast();
  const [amount, setAmount] = useState(INITIAL.amount);
  const [grade, setGrade] = useState(INITIAL.grade);
  const [decision, setDecision] = useState<Decision>(INITIAL.decision);
  const [reason, setReason] = useState(INITIAL.reason);
  const [remarks, setRemarks] = useState(INITIAL.remarks);
  const [held, setHeld] = useState(false);

  const approve = decision === 'approve';
  const sanction = Number(amount);
  const amountError = approve && sanction > APPLIED ? `Can't be more than the ${formatINR(APPLIED)} applied` : undefined;
  const amountHelper = approve && sanction > 0 && sanction < APPLIED ? 'Lower than applied · the customer accepts a revised KFS' : undefined;
  const valid = !!reason && !!remarks.trim() && (!approve || (sanction > 0 && !amountError && !!grade));

  const blocker = !reason
    ? 'Choose a reason code to submit'
    : !remarks.trim()
    ? 'Add remarks to submit'
    : approve && !(sanction > 0)
    ? 'Enter the sanction amount to submit'
    : amountError;

  const submit = () => {
    toast.show(`Decision submitted · ${PEOPLE.sunita.name}`, { tone: decision === 'reject' ? 'warning' : 'success' });
    goToTab(navigation, TABS.HOME);
  };
  const toggleHold = () => {
    toast.show(held ? 'Hold released' : `On hold · ${PEOPLE.sunita.name}`, { tone: held ? 'info' : 'warning' });
    setHeld(h => !h);
  };

  const pick = (d: string) => {
    setDecision(d as Decision);
    setReason('');
  };

  return (
    <ScreenLayout
      title="Make the decision"
      subtitle={`Step 7 of ${TOTAL_STAGES} · ${PEOPLE.sunita.appId} · ${CREDIT_MANAGER.name}`}
      stage={stageProps(7)}
      banner={<RoleTag />}
      footer={
        <ActionBar
          next={valid ? 'Back to Home · the officer is told' : undefined}
          hint={blocker ?? (held ? 'On hold · decide later' : undefined)}
          actions={[
            { label: held ? 'Release hold' : 'Hold', icon: 'clock', onPress: toggleHold },
            { label: 'Submit decision', disabled: !valid, onPress: submit },
          ]}
        />
      }>
      <NextStepCard
        title="Choose approve, send back or reject"
        description="Pick the outcome, add a reason and remarks, then submit. The field officer is told."
      />
      <SectionCard title="Approval trail" titleStyle="bold" icon="activity">
        <Timeline
          items={[
            ...TRAIL.map(t => ({ ...t, status: 'done' as const })),
            { title: 'Credit Manager · you', subtitle: 'Decision pending', status: 'current' },
          ]}
        />
      </SectionCard>

      <SectionCard title="Decision" icon="stamp" bodyStyle={styles.body}>
        <FieldRow>
          <AppTextInput
            title="Sanction amount"
            required
            prefix="₹"
            keyboardType="number-pad"
            maxLength={7}
            value={amount ? formatNumber(sanction) : ''}
            onChangeText={t => setAmount(t.replace(/\D/g, ''))}
            isError={!!amountError}
            errorMessage={amountError}
            helperText={amountHelper}
          />
          <AppDropdown title="Risk grade" value={grade} options={RISK_GRADES} onSelect={setGrade} />
        </FieldRow>
        <View style={styles.segment}>
          <SegmentedControl options={DECISIONS} value={decision} onChange={pick} />
        </View>
        <AppDropdown title="Reason code" placeholder="Choose a reason" value={reason} options={REASONS[decision]} onSelect={setReason} />
        <AppTextInput
          title="Remarks"
          required
          multiline
          value={remarks}
          onChangeText={setRemarks}
          helperText={approve ? CONDITION : undefined}
        />
      </SectionCard>
    </ScreenLayout>
  );
};

export default CreditDecisionScreen;
