import React, { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { AppButton, AppDropdown, AppText, KeyValueList, SectionCard, StatusChip } from '../../../../../components';
import { KeyValueItem } from '../../../../../components/KeyValueList';
import { formatINR } from '../../../../../utils/format';
import { useToast } from '../../../../../utils/provider/toastProvider';
import { responsiveSize as rs } from '../../../../../res';
import { ConfirmationView, Kfs, KfsLoan } from '../../../../../reduxSaga/TypeRequest/loanTypes';
import ScheduleSheet from '../../../Application/ScheduleSheet';
import { Frequency } from '../../../Application/LoanApplication/utils';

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
}

/** Part 1: the KFS of API 36 in the chosen language (a new language reads 36 again), and the schedule. */
const KfsTable: React.FC<Props> = ({ view, language, onLanguage }) => {
  const toast = useToast();
  const [reading, setReading] = useState(false);
  const [schedule, setSchedule] = useState(false);
  const kfs: Partial<Kfs> = view.kfs ?? {};
  const loan: KfsLoan = kfs.loan ?? {};
  const langLabel = view.languages.find(l => l.value === language)?.label ?? language;
  const frequency = loan.frequency?.toLowerCase() as Frequency | undefined;
  const fees = kfs.totalFees ?? loan.totalFees ?? kfs.fees?.reduce((t, f) => t + (f.total ?? 0), 0);
  const grievance = typeof kfs.grievance === 'string' ? kfs.grievance : kfs.grievance?.name;

  const items: KeyValueItem[] = [
    { label: 'Borrower', value: view.borrower.name },
    ...(view.coApplicant ? [{ label: 'Co-applicant', value: `${view.coApplicant.name} (${view.coApplicant.relation.toLowerCase()})` }] : []),
    { label: 'Loan amount', value: money(loan.amount), bold: true },
    { label: 'Tenure / frequency', value: `${loan.tenureMonths ?? '–'} months · ${frequency ?? '–'}` },
    { label: 'Interest (reducing)', value: loan.roi != null ? `${loan.roi.toFixed(2)}% p.a.` : '–' },
    { label: 'Yearly cost (APR)', value: (kfs.apr ?? loan.apr) != null ? `${kfs.apr ?? loan.apr}%` : '–' },
    { label: 'Fees', value: money(fees) },
    { label: 'Net disbursal', value: money(kfs.netDisbursal ?? loan.netDisbursal), bold: true },
    { label: 'Instalments', value: loan.instalment != null ? `${formatINR(loan.instalment)} × ${loan.instalments ?? '–'}` : '–' },
    { label: 'Total repayable', value: money(loan.totalRepayable) },
    ...(loan.firstDueDate ? [{ label: 'First instalment', value: withNote(loan.firstDueDate, 'est.') }] : []),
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
          icon={reading ? 'x' : 'volume'}
          title={reading ? 'Stop' : 'Read aloud'}
          onPress={() => {
            if (!reading) toast.show(`Read the KFS aloud in ${langLabel}`, { tone: 'info' });
            setReading(r => !r);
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
            <Pressable onPress={() => setSchedule(true)} hitSlop={8}>
              <AppText variant="sm" bold style={{ textDecorationLine: 'underline' }}>View the schedule</AppText>
            </Pressable>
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
        frequency={frequency}
      />
    </>
  );
};

const styles = StyleSheet.create({
  langRow: { flexDirection: 'row', alignItems: 'flex-end', gap: rs(10), marginTop: -rs(12) },
});

export default KfsTable;
