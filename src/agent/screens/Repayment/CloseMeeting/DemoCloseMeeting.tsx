import React, { useState } from 'react';
import { View } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import {
  ActionBar, AppDropdown, AppIcon, AppText, AppTextInput, Card, DenominationGrid, NextStepCard, PartStepper, ScreenLayout,
  SegmentedControl, StatusChip, denominationTotal,
} from '../../../../common/components';
import { formatINR, formatNumber } from '../../../../common/utils/format';
import { useToast } from '../../../../common/utils/provider/toastProvider';
import { useTheme } from '../../../../common/utils/provider/themeProvider';
import { TABS, goToTab, stageProps } from '../../const';
import { MEETING } from '../const';
import ResultHero from '../ResultHero';
import StatRow from '../StatRow';
import DepositSteps from './DepositSteps';
import { CASH_TO_DEPOSIT, COUNTED, DEPOSIT, DEPOSIT_TO, LOCK_NOTE, SUMMARY } from './const';
import { getStyles } from './styles';

/**
 * Close meeting. Route param { closed: true } opens the deposit state (193) directly;
 * otherwise it starts on the cash tally (192) and "Close meeting" switches to 193.
 */
const CloseMeetingScreen = () => {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const toast = useToast();
  const { theme: { themeColor } } = useTheme();
  const s = getStyles(themeColor);
  const [closed, setClosed] = useState<boolean>(!!route.params?.closed);
  const [denoms, setDenoms] = useState(COUNTED);
  const [depositTo, setDepositTo] = useState('branch');
  const [amount, setAmount] = useState(String(CASH_TO_DEPOSIT));
  const [handedTo, setHandedTo] = useState(DEPOSIT.handedTo[0]);
  const [slipRef, setSlipRef] = useState('');

  const counted = denominationTotal(denoms);
  const matches = counted === SUMMARY.cash;
  const overCash = Number(amount) > CASH_TO_DEPOSIT;
  const depositBlocker = !Number(amount)
    ? 'Enter the amount you are depositing'
    : overCash
    ? 'The deposit is more than the cash in hand'
    : depositTo === 'bank' && !slipRef.trim()
    ? 'Enter the deposit slip reference'
    : undefined;
  const backToCollect = () => goToTab(navigation, TABS.COLLECT);
  const finish = () => {
    toast.show(`Meeting closed · ${formatINR(Number(amount))} deposited`);
    backToCollect();
  };

  return (
    <ScreenLayout
      title="Close meeting"
      subtitle={`Step 10 of 10 · ${MEETING.name}`}
      stage={stageProps(10)}
      // A closed meeting is finished: back goes to today's meetings, not to the open meeting.
      onBack={closed ? backToCollect : undefined}
      footer={
        closed ? (
          <ActionBar
            next="Collect · today’s meetings"
            hint={depositBlocker}
            actions={[{ label: 'Back to today’s meetings', disabled: !!depositBlocker, onPress: finish }]}
          />
        ) : (
          <ActionBar
            next="Deposit the cash"
            hint={matches ? undefined : 'Counted cash must match the cash receipts to close.'}
            actions={[{ label: 'Close meeting', disabled: !matches, onPress: () => setClosed(true) }]}
          />
        )
      }>
      <NextStepCard
        title={closed ? 'Deposit the cash' : matches ? 'Cash matches · close the meeting' : 'Count the cash in hand'}
        description={
          closed
            ? `Hand ${formatINR(CASH_TO_DEPOSIT)} to the branch cashier, or deposit it at the bank and note the slip reference.`
            : `Count every note and coin. It must match the ${formatINR(SUMMARY.cash)} of cash receipts.`
        }
      />
      <Card>
        <PartStepper parts={['Count cash', 'Deposit']} current={closed ? 1 : 0} />
      </Card>
      {closed ? (
        <>
          <ResultHero
            burst
            icon="lock"
            title={`Meeting closed · ${DEPOSIT.closedAt}`}
            subtitle={`${formatINR(SUMMARY.collected)} collected · ${SUMMARY.paid} of ${SUMMARY.members} paid`}
          />

          <View style={s.field}>
            <AppText variant="sm" style={s.label}>Deposit to</AppText>
            <SegmentedControl options={DEPOSIT_TO} value={depositTo} onChange={setDepositTo} />
          </View>
          <View style={s.row}>
            <View style={s.col}>
              <AppTextInput
                title="Amount"
                required
                prefix="₹"
                keyboardType="number-pad"
                maxLength={7}
                value={amount ? formatNumber(Number(amount)) : ''}
                onChangeText={t => setAmount(t.replace(/\D/g, ''))}
                isError={overCash}
                errorMessage="More than the cash in hand."
              />
            </View>
            <View style={s.col}>
              {depositTo === 'branch' ? (
                <AppDropdown title="Handed to" value={handedTo} options={DEPOSIT.handedTo} onSelect={setHandedTo} />
              ) : (
                <AppTextInput title="Slip reference" placeholder="From the deposit slip" value={slipRef} onChangeText={setSlipRef} />
              )}
            </View>
          </View>
          <AppText variant="xs" tone="muted">
            Cash in hand: Bhatpur {formatINR(CASH_TO_DEPOSIT - SUMMARY.cash)} + Rampur {formatINR(SUMMARY.cash)}
          </AppText>

          <Card>
            <DepositSteps
              steps={[
                { label: `Closed ${DEPOSIT.closedAt}`, status: 'done' },
                { label: `Deposited ${DEPOSIT.depositedAt}`, status: 'done' },
                { label: 'Branch verifies', status: 'current' },
              ]}
            />
          </Card>
          <View style={s.deposited}>
            <StatusChip label="Deposited" tone="success" icon="check" size="md" />
            <AppText variant="xs" tone="muted">{DEPOSIT.reference} · verified in the admin panel</AppText>
          </View>
        </>
      ) : (
        <>
          <Card padded={false}>
            <View style={s.summary}>
              <View style={s.between}>
                <AppText variant="caps" tone="muted">Collected</AppText>
                <AppText variant="sm" tone="muted" num>due {formatINR(SUMMARY.due)}</AppText>
              </View>
              <AppText variant="title" num>{formatINR(SUMMARY.collected)}</AppText>
            </View>
            <StatRow
              items={[
                { label: 'Cash', value: formatINR(SUMMARY.cash) },
                { label: 'UPI', value: formatINR(SUMMARY.upi) },
                { label: 'Autopay', value: formatINR(SUMMARY.autopay) },
              ]}
            />
            <View style={s.counts}>
              <AppText variant="sm" num>Partial {SUMMARY.partial}</AppText>
              <AppText variant="sm" num>Not paid {SUMMARY.notPaid}</AppText>
              <AppText variant="sm" num>Absent {SUMMARY.absent}</AppText>
              <AppText variant="sm" num>Attendance {SUMMARY.attendance}%</AppText>
            </View>
          </Card>

          <Card style={s.tally}>
            <View style={s.between}>
              <View style={s.inline}>
                <AppIcon name="wallet" size={18} color={themeColor.textMuted} />
                <AppText variant="h2">Count the cash</AppText>
              </View>
              <StatusChip
                label={matches ? 'Matches' : 'Does not match'}
                tone={matches ? 'success' : 'danger'}
                icon={matches ? 'check' : 'alert'}
                size="sm"
              />
            </View>
            <DenominationGrid counts={denoms} onChange={setDenoms} />
            <View style={s.between}>
              <AppText variant="sm" num>Counted {formatINR(counted)}</AppText>
              <AppText variant="sm" num>Cash receipts {formatINR(SUMMARY.cash)}</AppText>
            </View>
          </Card>

          <View style={s.lockNote}>
            <AppIcon name="lock" size={18} color={themeColor.textMuted} />
            <AppText variant="xs" tone="muted" style={s.lockText}>{LOCK_NOTE}</AppText>
          </View>
        </>
      )}
    </ScreenLayout>
  );
};

export default CloseMeetingScreen;
