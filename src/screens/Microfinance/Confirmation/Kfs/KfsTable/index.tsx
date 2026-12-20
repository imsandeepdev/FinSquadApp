import React, { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { AppDropdown, AppText, Callout, KeyValueList, SectionCard, StatusChip, Toggle } from '../../../../../components';
import { responsiveSize as rs } from '../../../../../res';
import { ConfirmationView } from '../../../../../reduxSaga/TypeRequest/loanTypes';
import ScheduleSheet from '../../../Application/ScheduleSheet';

interface Props {
  view: ConfirmationView;
  language: string;
  onLanguage: (l: string) => void;
  /** The officer read it out to her (sent with 38). */
  readAloud: boolean;
  onReadAloud: (v: boolean) => void;
  /** Hindi, or a thumb impression: the server refuses the confirmation without it. */
  readAloudRequired: boolean;
}

/** Part 1: the KFS of API 36 in the chosen language (a new language reads 36 again), drawn from the server's own rows, and the schedule. */
const KfsTable: React.FC<Props> = ({ view, language, onLanguage, readAloud, onReadAloud, readAloudRequired }) => {
  const [schedule, setSchedule] = useState(false);
  const { kfs, kfsText } = view;
  const langLabel = view.languages.find(l => l.value === language)?.label ?? language;

  return (
    <>
      <View style={styles.lang}>
        <AppDropdown title="KFS language" value={language} options={view.languages} onSelect={onLanguage} />
      </View>
      {kfsText ? (
        <>
          <View style={styles.head}>
            <AppText variant="h2" style={{ flex: 1 }}>{kfsText.title}</AppText>
            <StatusChip label={langLabel} keepCase size="sm" />
          </View>
          {kfsText.notice ? <Callout tone="warning" icon="alert" description={kfsText.notice} /> : null}
          {kfsText.sections.map((section, i) => (
            <SectionCard
              key={section.title}
              title={section.title}
              titleStyle="bold"
              icon="file"
              footer={
                i === kfsText.sections.length - 1 ? (
                  <>
                    {kfs?.schedule?.length ? (
                      <Pressable onPress={() => setSchedule(true)} hitSlop={8} accessibilityRole="button">
                        <AppText variant="sm" bold style={{ textDecorationLine: 'underline' }}>{kfsText.schedule.title}</AppText>
                      </Pressable>
                    ) : null}
                    <AppText variant="xs" tone="muted" numberOfLines={1}>{kfs?.sha256 ? `KFS ${kfs.sha256.slice(0, 10)}` : ''}</AppText>
                  </>
                ) : undefined
              }>
              <KeyValueList divided items={section.rows.map(r => ({ label: r.label, value: r.value, bold: r.strong }))} />
            </SectionCard>
          ))}
        </>
      ) : null}
      <Toggle
        label="I read the KFS out to the customer"
        description={`Every line, in ${langLabel}`}
        value={readAloud}
        onValueChange={onReadAloud}
        error={readAloudRequired && !readAloud ? 'Required' : undefined}
      />
      <ScheduleSheet
        visible={schedule}
        onClose={() => setSchedule(false)}
        amount={kfs?.loan?.amount}
        tenureMonths={kfs?.loan?.tenureMonths}
        schedule={kfs?.schedule ?? []}
        labels={kfsText?.schedule}
      />
    </>
  );
};

const styles = StyleSheet.create({
  lang: { marginTop: -rs(12) },
  head: { flexDirection: 'row', alignItems: 'center', gap: rs(8) },
});

export default KfsTable;
