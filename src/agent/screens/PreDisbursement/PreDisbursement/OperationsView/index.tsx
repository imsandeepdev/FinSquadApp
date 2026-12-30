import React from 'react';
import { View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { ActionBar, AppIcon, AppText, Avatar, Card, KeyValueList, NextStepCard, ScreenLayout, StatusChip } from '../../../../../common/components';
import { useTheme } from '../../../../../common/utils/provider/themeProvider';
import { useToast } from '../../../../../common/utils/provider/toastProvider';
import { MFI_ROUTES } from '../../../../../common/utils/const';
import { formatINR } from '../../../../../common/utils/format';
import { TOTAL_STAGES, stageProps } from '../../../const';
import Checklist from '../Checklist';
import { ChecklistItem, OPS_VIEW, PAYOUT } from '../const';
import { styles } from './styles';

const CHECKS: ChecklistItem[] = OPS_VIEW.checks.map(title => ({ key: title, title, owner: 'system', meta: '', status: 'done' }));

/** S92 operations view (mockup 181): every check done, maker marks the payout ready. */
const OperationsView: React.FC = () => {
  const navigation = useNavigation<any>();
  const { theme: { themeColor } } = useTheme();
  const toast = useToast();
  const { applicant } = OPS_VIEW;

  const markReady = () => {
    toast.show(`Marked ready to disburse · ${applicant.name}`);
    navigation.navigate(MFI_ROUTES.DISBURSEMENT, { role: 'finance' });
  };

  return (
    <ScreenLayout
      title="Mark ready to pay out"
      subtitle={`Step 8 of ${TOTAL_STAGES} · ${OPS_VIEW.appId} · ${OPS_VIEW.officer}`}
      stage={stageProps(8)}
      banner={
        <View style={styles.roleRow}>
          <StatusChip label="Operations view" tone="review" icon="shieldCheck" size="sm" />
          <AppText variant="xs" tone="muted" numberOfLines={1} style={styles.roleNote}>shown only with this role · same app</AppText>
        </View>
      }
      footer={
        <ActionBar
          next="Disbursement queue · finance sends the payout"
          actions={[
            {
              label: 'Mark ready to disburse',
              icon: 'checkCircle',
              onPress: markReady,
            },
          ]}
        />
      }>
      <NextStepCard
        title={`Mark ${applicant.name.split(' ')[0]}'s loan ready to disburse`}
        description={`All ${CHECKS.length} checks are done. Marking it ready lets finance send the payout.`}
      />
      <Card>
        <View style={styles.summary}>
          <Avatar name={applicant.name} size={48} />
          <View style={styles.summaryText}>
            <AppText variant="h2" numberOfLines={1}>{applicant.name}</AppText>
            <AppText variant="sm" tone="muted" num>{`${formatINR(applicant.amount!)} · ${OPS_VIEW.grade}`}</AppText>
          </View>
          <StatusChip label="Sanctioned" tone="success" icon="checkCircle" size="sm" />
        </View>
      </Card>

      <Checklist items={CHECKS} compact />

      <Card>
        <KeyValueList
          items={[
            { label: 'Mode', value: `${PAYOUT.mode} · ${OPS_VIEW.account}` },
            { label: 'Planned date', value: PAYOUT.plannedDate },
            { label: 'Net amount', value: formatINR(PAYOUT.net), bold: true },
          ]}
        />
      </Card>

      <View style={styles.note}>
        <AppIcon name="shield" size={16} color={themeColor.textMuted} />
        <AppText variant="caption" tone="muted" style={styles.noteText}>
          A second person authorises the payout · you can’t authorise your own.
        </AppText>
      </View>
    </ScreenLayout>
  );
};

export default OperationsView;
