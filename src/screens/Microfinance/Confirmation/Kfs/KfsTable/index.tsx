import React, { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { AppButton, AppDropdown, AppText, KeyValueList, SectionCard, StatusChip } from '../../../../../components';
import { formatINR } from '../../../../../utils/format';
import { useToast } from '../../../../../utils/provider/toastProvider';
import { responsiveSize as rs } from '../../../../../res';
import { DEMO_LOAN, PEOPLE } from '../../../mock';
import ScheduleSheet from '../../../Application/ScheduleSheet';
import { LANGUAGES } from '../const';

const withNote = (main: string, note: string) => (
  <AppText variant="sm" num style={{ fontWeight: '500' }}>
    {main} <AppText variant="xs" tone="muted">{note}</AppText>
  </AppText>
);

interface Props {
  language: string;
  onLanguage: (l: string) => void;
}

/** Phase 1 (166): KFS language + read aloud, then the Key Fact Statement of the proposed terms. */
const KfsTable: React.FC<Props> = ({ language, onLanguage }) => {
  const toast = useToast();
  const [reading, setReading] = useState(false);
  const [schedule, setSchedule] = useState(false);
  const L = DEMO_LOAN;
  return (
    <>
      <View style={styles.langRow}>
        <View style={{ flex: 1 }}>
          <AppDropdown title="KFS language" value={language} options={LANGUAGES} onSelect={onLanguage} />
        </View>
        <AppButton
          variant="secondary"
          icon={reading ? 'x' : 'volume'}
          title={reading ? 'Stop' : 'Read aloud'}
          onPress={() => {
            if (!reading) toast.show(`Read aloud plays the KFS in ${language} (demo)`, { tone: 'info' });
            setReading(r => !r);
          }}
        />
      </View>
      <AppText variant="caption" tone="muted" style={{ marginTop: -rs(4) }}>
        Also <AppText variant="caption" bold>Hindi</AppText> · other languages coming soon
      </AppText>
      <SectionCard
        title="Key Fact Statement"
        titleStyle="bold"
        icon="file"
        meta={<StatusChip label="Proposed · v1" keepCase size="sm" />}
        footer={
          <>
            <Pressable onPress={() => setSchedule(true)} hitSlop={8}>
              <AppText variant="sm" bold style={{ textDecorationLine: 'underline' }}>View full KFS & schedule</AppText>
            </Pressable>
            <AppText variant="xs" tone="muted">kfs-v1</AppText>
          </>
        }>
        <KeyValueList
          items={[
            { label: 'Borrower', value: PEOPLE.sunita.name },
            { label: 'Co-applicant', value: PEOPLE.ramesh.name },
            { label: 'Loan amount', value: formatINR(L.amount), bold: true },
            { label: 'Tenure / frequency', value: `${L.tenureMonths} months · ${L.frequency}` },
            { label: 'Interest (reducing)', value: `${L.roiPercent.toFixed(2)}% p.a.` },
            { label: 'Yearly cost (APR)', value: `${L.apr}%` },
            { label: 'Processing fee', value: withNote(formatINR(L.processingFee), `incl. GST ${formatINR(L.gst)}`) },
            { label: 'Insurance premium', value: formatINR(L.insurance) },
            { label: 'Net disbursal', value: formatINR(L.netDisbursal), bold: true },
            { label: 'Instalments', value: `${formatINR(L.emi)} × ${L.instalments - 1} + ${formatINR(L.lastEmi)}` },
            { label: 'Total repayable', value: formatINR(L.totalRepayable) },
            { label: 'First instalment', value: withNote(L.firstDue, 'est.') },
            { label: 'Prepay · penal', value: 'Nil · Nil' },
            { label: 'Cooling-off', value: '3 days' },
            { label: 'Grievance', value: 'Nodal officer · placeholder' },
          ]}
        />
      </SectionCard>
      <ScheduleSheet visible={schedule} onClose={() => setSchedule(false)} />
    </>
  );
};

const styles = StyleSheet.create({
  langRow: { flexDirection: 'row', alignItems: 'flex-end', gap: rs(10), marginTop: -rs(12) },
});

export default KfsTable;
