import React, { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { AppButton, AppDropdown, AppText, KeyValueList, SectionCard, StatusChip } from '../../../../../components';
import { KeyValueItem } from '../../../../../components/KeyValueList';
import { formatINR } from '../../../../../utils/format';
import { useToast } from '../../../../../utils/provider/toastProvider';
import { responsiveSize as rs } from '../../../../../res';
import { fromApiDate } from '../../../../../reduxSaga/Helper/apiHelper';
import { ConfirmationView, Kfs, KfsLoan } from '../../../../../reduxSaga/TypeRequest/loanTypes';
import ScheduleSheet from '../../../Application/ScheduleSheet';

const withNote = (main: string, note: string) => (
  <AppText variant="sm" num style={{ fontWeight: '500' }}>
    {main} <AppText variant="xs" tone="muted">{note}</AppText>
  </AppText>
);

const money = (v: number | undefined) => (v != null ? formatINR(v) : '–');

interface Props {
  view: ConfirmationView;
  /** "en" / "hi". */
  language: string;
  onLanguage: (value: string) => void;
  /** The officer read it out to her (sent with 38). */
  readAloud: boolean;
  onReadAloud: (v: boolean) => void;
}

/** Part 1: the KFS of API 36 in the chosen language (a new language reads 36 again), and the schedule. */
const KfsTable: React.FC<Props> = ({ view, language, onLanguage, readAloud, onReadAloud }) => {
  const toast = useToast();
  const [schedule, setSchedule] = useState(false);
  const kfs: Partial<Kfs> = view.kfs ?? {};
  const loan: KfsLoan = kfs.loan ?? {};
  const langLabel = view.languages.find(l => l.value === language)?.label ?? language;
  const grievance = [kfs.grievance?.officer, kfs.grievance?.phone].filter(Boolean).join(' · ');
  const last = loan.lastInstalment && loan.lastInstalment !== loan.instalment ? `last ${formatINR(loan.lastInstalment)}` : '';

  const items: KeyValueItem[] = [
    { label: 'Borrower', value: view.borrower.name },
    ...(view.coApplicant ? [{ label: 'Co-applicant', value: `${view.coApplicant.name} (${view.coApplicant.relation.toLowerCase()})` }] : []),
    ...(kfs.nominee ? [{ label: 'Nominee', value: kfs.nominee.name }] : []),
    ...(loan.productName ? [{ label: 'Scheme', value: loan.productName }] : []),
    { label: 'Loan amount', value: money(loan.amount), bold: true },
    { label: 'Tenure / frequency', value: `${loan.tenureMonths ?? '–'} months · ${loan.frequency?.toLowerCase() ?? '–'}` },
    { label: 'Interest (reducing)', value: loan.interestRate != null ? `${loan.interestRate}% p.a.` : '–' },
    { label: 'Yearly cost (APR)', value: kfs.apr != null ? `${kfs.apr}%` : '–' },
    ...(kfs.fees?.lines ?? []).map(f => ({ label: f.name, value: withNote(formatINR(f.total), f.gst ? 'incl. GST' : '') })),
    { label: 'Total fees', value: money(kfs.fees?.totalFees) },
    { label: 'Net disbursal', value: money(kfs.netDisbursal), bold: true },
    { label: 'Instalments', value: loan.instalment != null ? withNote(`${formatINR(loan.instalment)} × ${loan.instalments ?? '–'}`, last) : '–' },
    { label: 'Total interest', value: money(loan.totalInterest) },
    { label: 'Total repayable', value: money(loan.totalRepayable) },
    ...(loan.firstDueDate ? [{ label: 'First instalment', value: withNote(fromApiDate(loan.firstDueDate), 'est.') }] : []),
    { label: 'Prepay · penal', value: `${kfs.prepaymentCharges ?? 'Nil'} · ${kfs.penalCharges ?? 'Nil'}` },
    ...(kfs.coolingOffDays != null ? [{ label: 'Cooling-off', value: `${kfs.coolingOffDays} days` }] : []),
    ...(grievance ? [{ label: 'Grievance', value: grievance }] : []),
  ];

  return (
    <>
      <View style={styles.langRow}>
        <View style={{ flex: 1 }}>
          <AppDropdown title="KFS language" value={language} options={view.languages} onSelect={onLanguage} />
        </View>
        <AppButton
          variant="secondary"
          icon={readAloud ? 'check' : 'volume'}
          title={readAloud ? 'Read to her' : 'Read aloud'}
          onPress={() => {
            if (!readAloud) toast.show(`Read the KFS aloud in ${langLabel}`, { tone: 'info' });
            onReadAloud(!readAloud);
          }}
        />
      </View>
      <SectionCard
        title="Key Fact Statement"
        titleStyle="bold"
        icon="file"
        meta={<StatusChip label={`${langLabel}`} keepCase size="sm" />}
        footer={
          <>
            {kfs.schedule?.length ? (
              <Pressable onPress={() => setSchedule(true)} hitSlop={8}>
                <AppText variant="sm" bold style={{ textDecorationLine: 'underline' }}>View the schedule</AppText>
              </Pressable>
            ) : null}
            <AppText variant="xs" tone="muted" numberOfLines={1}>{view.kfs?.sha256 ? `KFS ${view.kfs.sha256.slice(0, 10)}` : ''}</AppText>
          </>
        }>
        <KeyValueList items={items} />
      </SectionCard>
      <ScheduleSheet
        visible={schedule}
        onClose={() => setSchedule(false)}
        amount={loan.amount}
        tenureMonths={loan.tenureMonths}
        schedule={kfs.schedule ?? []}
      />
    </>
  );
};

const styles = StyleSheet.create({
  langRow: { flexDirection: 'row', alignItems: 'flex-end', gap: rs(10), marginTop: -rs(12) },
});

export default KfsTable;
