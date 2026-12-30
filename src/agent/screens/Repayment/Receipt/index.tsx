import React from 'react';
import { Share, View } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { ActionBar, AppText, Card, KeyValueList, NextStepCard, ScreenLayout, StatusChip, SuccessBurst } from '../../../../common/components';
import type { KeyValueItem } from '../../../../common/components/KeyValueList';
import { MFI_ROUTES } from '../../../../common/utils/const';
import { formatINR } from '../../../../common/utils/format';
import { useTheme } from '../../../../common/utils/provider/themeProvider';
import { useToast } from '../../../../common/utils/provider/toastProvider';
import { TABS, goToTab } from '../../const';
import { DEMO_RECEIPT, MEETING } from '../const';
import { Receipt } from '../types';
import { getStyles } from './styles';

const BACK_TO: Record<string, string> = {
  [MFI_ROUTES.CENTER_MEETING]: 'Back to the center meeting',
  [MFI_ROUTES.OVERDUE]: 'Back to the overdue list',
  [MFI_ROUTES.LOAN_ACCOUNT]: 'Back to the loan account',
};

/** Receipt (191). Route params: { receipt } from the collect sheet; Geeta Nishad's demo receipt otherwise. */
const ReceiptScreen = () => {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const { theme: { themeColor } } = useTheme();
  const toast = useToast();
  const s = getStyles(themeColor);
  const r: Receipt = route.params?.receipt ?? DEMO_RECEIPT;

  const details: KeyValueItem[] = [
    { label: 'Customer', value: r.customer },
    { label: 'Loan', value: r.loanId },
    { label: 'Time', value: r.time },
    { label: 'Collected by', value: r.collectedBy },
    ...(r.balanceCarried > 0 ? [{ label: 'Balance carried', value: formatINR(r.balanceCarried), tone: 'warning' as const, bold: true }] : []),
    ...(r.promise ? [{ label: 'Promise', value: r.promise }] : []),
    { label: 'Outstanding', value: formatINR(r.outstanding) },
    { label: 'Next due', value: r.nextDue },
  ];

  // The receipt opens on top of the screen that launched the collect sheet (center meeting or overdue list).
  const { routes, index } = navigation.getState();
  const origin = routes[index - 1]?.name;
  const done = () => (origin ? navigation.goBack() : goToTab(navigation, TABS.COLLECT));

  const share = () =>
    Share.share({ message: `Receipt ${r.no}: ${formatINR(r.amount)} received from ${r.customer} (${r.loanId}) on ${r.time}.` });

  return (
    <ScreenLayout
      title="Receipt"
      subtitle={`${MEETING.name} · ${MEETING.dateLong}`}
      closeIcon
      footer={
        <ActionBar
          next={BACK_TO[origin ?? ''] ?? 'Collect · today’s meetings'}
          actions={[
            { label: 'Print', icon: 'printer', onPress: () => toast.show('Receipt sent to printer (demo)') },
            { label: 'Share', onPress: share },
            { label: 'Done', onPress: done },
          ]}
        />
      }>
      <NextStepCard
        state="done"
        title="Receipt saved · hand the customer the printout"
        description={r.sms ? 'The SMS is queued and goes out when you are back online.' : 'The customer also gets the receipt by SMS.'}
      />
      <Card variant="ink" padded={false} style={s.toast}>
        <View style={s.burst}>
          <SuccessBurst size={32} />
        </View>
        <AppText variant="body" bold tone="inverse" style={s.grow}>
          Saved · {formatINR(r.amount)} from {r.customer}
        </AppText>
      </Card>

      <Card variant="dashed" padded={false}>
        <View style={s.head}>
          <AppText variant="caps" tone="muted">Receipt</AppText>
          <AppText variant="sm" bold num>{r.no}</AppText>
          <AppText variant="caption" tone="muted">RCT number after sync</AppText>
          <AppText variant="display" num style={s.amount}>{formatINR(r.amount)}</AppText>
          <AppText variant="xs" tone="muted">
            {r.mode}{r.partial ? ' · partial' : ''} · installment {r.instalment}
          </AppText>
        </View>
        <View style={s.rule}>
          <KeyValueList items={details} />
        </View>
      </Card>

      <View style={s.chips}>
        {r.sms ? <StatusChip label="SMS queued · offline" tone="warning" icon="clock" size="sm" /> : null}
        <StatusChip label="Printed" tone="success" icon="printer" size="sm" />
      </View>
    </ScreenLayout>
  );
};

export default ReceiptScreen;
