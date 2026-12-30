import React, { useState } from 'react';
import { Pressable, View } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import {
  ActionBar, AppButton, AppText, BottomSheet, Callout, Card, KeyValueList, ListRow, NextStepCard, ScreenLayout,
  SectionCard, StatusChip,
} from '../../../../common/components';
import { MFI_ROUTES } from '../../../../common/utils/const';
import { formatINR } from '../../../../common/utils/format';
import { useTheme } from '../../../../common/utils/provider/themeProvider';
import ScheduleSheet from '../../Application/ScheduleSheet';
import { DEMO_LOAN, TODAY } from '../../mock';
import { MEETING } from '../const';
import CollectPayment from '../CollectPayment';
import StatRow from '../StatRow';
import { ACCOUNTS, CHIPS, TERMS } from './const';
import { getStyles } from './styles';

/**
 * Loan account (195). Route param { member: 'geeta' } shows her partial, { member: 'rani' } her closed loan
 * (repeat loan enabled); default is Sunita Devi's active loan.
 */
const LoanAccountScreen = () => {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const { theme: { themeColor } } = useTheme();
  const s = getStyles(themeColor);
  const a = ACCOUNTS[route.params?.member] ?? ACCOUNTS.sunita;
  const [scheduleOpen, setScheduleOpen] = useState(false);
  const [quoteOpen, setQuoteOpen] = useState(false);
  const [collectOpen, setCollectOpen] = useState(false);
  const payoff = a.outstanding + a.overdue;
  const nextDate = a.nextDue.split(' · ')[0];

  return (
    <ScreenLayout
      title={a.name}
      subtitle={`${a.loanId} · ${a.group}`}
      footer={
        a.closed ? (
          <ActionBar
            next="Repeat loan offer · cycle 2"
            hint="Fully repaid · eligible for a repeat loan"
            actions={[{ label: 'Repeat loan', icon: 'repeat', onPress: () => navigation.navigate(MFI_ROUTES.REPEAT_LOAN) }]}
          />
        ) : (
          <ActionBar
            hint={a.overdue > 0 ? `${formatINR(a.overdue)} overdue · repeat opens when the loan closes` : 'Nothing due until 12 Jan · repeat opens when the loan closes'}
            actions={[
              { label: 'Repeat loan', icon: 'repeat', disabled: true },
              { label: 'Pay off loan', onPress: () => setQuoteOpen(true) },
              { label: 'Collect payment', onPress: () => setCollectOpen(true) },
            ]}
          />
        )
      }>
      {a.closed ? (
        <NextStepCard title="Fully repaid · she can take a repeat loan" description={`Closed on ${a.nextDue}. Offer her the next cycle with a larger amount.`} />
      ) : a.overdue > 0 ? (
        <NextStepCard
          title={`${formatINR(a.overdue)} overdue · collect it`}
          description={`Then the next installment is due ${nextDate}.`}
        />
      ) : (
        <NextStepCard
          state="done"
          title={`Next installment ${nextDate} · nothing due today`}
          description={`${formatINR(a.emi)} a month. Collect early only if she wants to pay ahead.`}
        />
      )}
      <View style={s.terms}>
        {a.closed ? (
          <StatusChip label="Closed · fully repaid" tone="success" icon="checkCircle" />
        ) : (
          <StatusChip label="Active" tone="success" icon="checkCircle" />
        )}
        <AppText variant="xs" tone="muted">{TERMS}</AppText>
      </View>

      <Card padded={false}>
        <StatRow
          topBorder={false}
          items={[
            { label: 'Paid', value: a.paid, format: n => `${Math.round(n)} / ${DEMO_LOAN.instalments}` },
            { label: 'Outstanding', value: a.outstanding, format: formatINR },
            { label: 'Overdue', value: a.overdue, format: formatINR, danger: a.overdue > 0 },
          ]}
        />
        <View style={s.nextDue}>
          <AppText variant="sm" tone="muted">{a.closed ? 'Closed on' : 'Next due'} <AppText variant="sm" bold num>{a.nextDue}</AppText></AppText>
        </View>
      </Card>

      <SectionCard
        title="Schedule"
        icon="calendar"
        titleStyle="bold"
        flush
        meta={
          a.closed ? undefined : (
            <Pressable onPress={() => setScheduleOpen(true)} hitSlop={8}>
              <AppText variant="xs" bold style={s.link}>All {DEMO_LOAN.instalments}</AppText>
            </Pressable>
          )
        }>
        {a.scheduleDates.map((d, i) => (
          <ListRow
            key={d}
            divider={i > 0}
            leading={<View style={s.step}><AppText variant="xs" bold num>{i + 1}</AppText></View>}
            title={d}
            right={
              <View style={s.scheduleRight}>
                <AppText variant="sm" bold num>{formatINR(a.emi)}</AppText>
                {a.chips[i] ? <StatusChip size="sm" {...CHIPS[a.chips[i]]} /> : null}
              </View>
            }
          />
        ))}
      </SectionCard>

      <SectionCard title="Payments" icon="receipt" titleStyle="bold" flush>
        {a.payments.map(p => (
          <ListRow
            key={p.ref}
            icon="wallet"
            tone="success"
            title={p.ref}
            subtitle={p.when}
            right={<AppText variant="sm" bold num>{formatINR(p.amount)}</AppText>}
          />
        ))}
      </SectionCard>

      <ScheduleSheet visible={scheduleOpen} onClose={() => setScheduleOpen(false)} />
      {a.member ? <CollectPayment visible={collectOpen} member={a.member} onClose={() => setCollectOpen(false)} /> : null}

      <BottomSheet
        visible={quoteOpen}
        onClose={() => setQuoteOpen(false)}
        title="Pay off loan"
        meta={`Quote · ${TODAY.short}`}
        footer={<AppButton variant="secondary" size="lg" title="Close" onPress={() => setQuoteOpen(false)} />}>
        <View style={s.quote}>
          <KeyValueList
            divided
            items={[
              { label: 'Principal outstanding', value: formatINR(a.outstanding) },
              ...(a.overdue > 0 ? [{ label: 'Overdue', value: formatINR(a.overdue), tone: 'danger' as const }] : []),
              { label: 'Prepayment charge', value: 'Nil · ₹0', tone: 'success' },
              { label: 'Pay-off amount', value: formatINR(payoff), bold: true },
            ]}
          />
          <Callout
            tone="info"
            icon="info"
            title="No prepayment charge"
            description={`The quote is valid today only (${MEETING.dateLong}). Collect it at a meeting or at the branch.`}
          />
        </View>
      </BottomSheet>
    </ScreenLayout>
  );
};

export default LoanAccountScreen;
