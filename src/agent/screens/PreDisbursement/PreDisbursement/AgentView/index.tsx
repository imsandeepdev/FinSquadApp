import React, { useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import {
  ActionBar, AppIcon, AppText, Callout, Card, DataTable, KeyValueList, NextStepCard, ScreenLayout, SectionCard, SegmentedControl, StatusChip,
} from '../../../../../common/components';
import type { Column } from '../../../../../common/components';
import { useTheme } from '../../../../../common/utils/provider/themeProvider';
import { useToast } from '../../../../../common/utils/provider/toastProvider';
import { formatINR } from '../../../../../common/utils/format';
import { TOTAL_STAGES, stageProps } from '../../../const';
import { DEMO_LOAN } from '../../../mock';
import ScheduleSheet from '../../../Application/ScheduleSheet';
import { MANDATE, MAX_DEBIT } from '../../Mandate/const';
import Checklist, { checklistCount } from '../Checklist';
import {
  AUTOPAY_CASE, CASH_CASE, MODE_OPTIONS, OWNER_LABEL, PAYOUT, READY_CTA, RepaymentMode, SCHEDULE_PREVIEW, withProgress,
} from '../const';
import { getStyles } from './styles';

interface Props {
  initialMode: RepaymentMode;
  /** Set by CentreDeclaration when it pops back here. */
  declarationSigned?: boolean;
  /** Set by Esign once both signers have signed. */
  esigned?: boolean;
}

type ScheduleRow = (typeof SCHEDULE_PREVIEW)[number];

const SCHEDULE_COLUMNS: Column<ScheduleRow>[] = [
  { key: 'n', title: '#', flex: 0.5 },
  { key: 'due', title: 'Due date', flex: 1.4, align: 'right' },
  { key: 'emi', title: 'EMI', align: 'right' },
  { key: 'principal', title: 'Principal', flex: 1.2, align: 'right' },
  { key: 'interest', title: 'Interest', flex: 1.1, align: 'right' },
  { key: 'balance', title: 'Balance', flex: 1.2, align: 'right' },
];

/** S92 agent view: checklist, repayment mode, bank, payout and schedule (mockups 175, 176, 178). */
const AgentView: React.FC<Props> = ({ initialMode, declarationSigned, esigned }) => {
  const navigation = useNavigation<any>();
  const { theme: { themeColor } } = useTheme();
  const s = getStyles(themeColor);
  const toast = useToast();
  const [mode, setMode] = useState<RepaymentMode>(initialMode);
  const [scheduleOpen, setScheduleOpen] = useState(false);

  const autopay = mode === 'autopay';
  const kase = autopay ? AUTOPAY_CASE : CASH_CASE;
  const items = withProgress(kase.items, [declarationSigned && 'declaration', esigned && 'agreement'].filter(Boolean) as string[]);
  const { done, total } = checklistCount(items);
  const ready = done === total;
  const open = items.find(it => it.status === 'current');
  const cta = ready || !open ? READY_CTA : kase.ctas[open.key];
  // Your own open row = "do this now"; a customer row, or only operations left = "waiting".
  const mine = !ready && open?.owner === 'you';

  // CentreDeclaration and Esign pop back here with `declarationSigned` / `esigned`.
  useEffect(() => {
    if (declarationSigned) toast.show('Centre declaration signed');
  }, [declarationSigned, toast]);
  useEffect(() => {
    if (esigned) toast.show('Loan agreement e-signed');
  }, [esigned, toast]);

  const go = ({ route, toast: message }: { route: string; toast?: string }) => {
    if (message) toast.show(message);
    navigation.navigate(route);
  };

  return (
    <ScreenLayout
      title="Get ready for payout"
      subtitle={`Step 8 of ${TOTAL_STAGES} · ${kase.subtitle}`}
      stage={stageProps(8)}
      footer={
        <ActionBar
          next={cta.next}
          hint={
            !ready && cta.hint ? (
              <View style={s.hint}>
                <AppIcon name="arrowRight" size={16} color={themeColor.textMuted} />
                <AppText variant="xs" tone="muted">
                  Then <AppText variant="xs" bold>operations</AppText> marks it ready to disburse
                </AppText>
              </View>
            ) : undefined
          }
          actions={[{ label: cta.label, icon: cta.icon, onPress: () => go(cta) }]}
        />
      }>
      <NextStepCard
        state={mine ? 'now' : 'waiting'}
        who={mine ? undefined : ready || !open ? 'Operations' : OWNER_LABEL[open.owner]}
        title={cta.card.title}
        description={cta.card.description}
        progress={{ done, total, label: `${done} of ${total} checks done` }}
      />

      <Checklist items={items} onAction={go} />

      <View style={s.modeGroup}>
        <AppText variant="sm" bold tone="muted">Repayment mode</AppText>
        <SegmentedControl options={MODE_OPTIONS} value={mode} onChange={v => setMode(v as RepaymentMode)} />
      </View>

      {autopay ? (
        <SectionCard
          title="Autopay mandate"
          icon="repeat"
          titleStyle="bold"
          meta={<StatusChip label="Awaiting customer" tone="warning" icon="clock" size="sm" />}>
          <KeyValueList
            items={[
              { label: 'Mode', value: 'UPI AutoPay' },
              { label: 'Max debit', value: `${formatINR(MAX_DEBIT)} / month` },
              { label: 'Period', value: `${MANDATE.start} – ${MANDATE.ends}` },
            ]}
          />
        </SectionCard>
      ) : null}

      <Card>
        <View style={s.bankRow}>
          <View style={s.bankTile}>
            <AppText variant="sm" bold tone="muted">{kase.bank.tile}</AppText>
          </View>
          <View style={s.bankText}>
            <AppText variant="sm" bold>{kase.bank.name}</AppText>
            <AppText variant="caption" tone="muted" num>{kase.bank.detail}</AppText>
          </View>
          <StatusChip label="Penny-drop" tone="success" icon="check" size="sm" />
        </View>
        <AppText variant="xs" style={s.holder}>
          {kase.bank.holder} · name match <AppText variant="xs" bold tone="success">100%</AppText> with KYC record
        </AppText>
      </Card>

      <Card>
        <KeyValueList
          items={[
            { label: 'Mode', value: `${PAYOUT.mode} to bank` },
            { label: 'Planned date', value: PAYOUT.plannedDate },
            { label: 'Net amount to credit', value: formatINR(PAYOUT.net), bold: true },
          ]}
        />
      </Card>

      <SectionCard title="Repayment schedule" icon="calendar" titleStyle="bold" meta={`first 4 of ${DEMO_LOAN.instalments}`}>
        <DataTable columns={SCHEDULE_COLUMNS} rows={SCHEDULE_PREVIEW} />
        <Pressable onPress={() => setScheduleOpen(true)} style={s.link} hitSlop={8}>
          <AppText variant="sm" bold>{`View all ${DEMO_LOAN.instalments} installments`}</AppText>
        </Pressable>
      </SectionCard>

      <Callout tone="info" icon="clipboard">
        <AppText variant="xs">
          <AppText variant="xs" bold>Ready to disburse: with operations.</AppText> Marking ready and sending money happen in the admin panel.
        </AppText>
      </Callout>

      <ScheduleSheet visible={scheduleOpen} onClose={() => setScheduleOpen(false)} />
    </ScreenLayout>
  );
};

export default AgentView;
