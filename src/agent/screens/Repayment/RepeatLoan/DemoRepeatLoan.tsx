import React from 'react';
import { View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { ActionBar, AppIcon, AppText, Card, KeyValueList, NextStepCard, ScreenLayout, StatusChip } from '../../../../common/components';
import { MFI_ROUTES } from '../../../../common/utils/const';
import { formatINR } from '../../../../common/utils/format';
import { useTheme } from '../../../../common/utils/provider/themeProvider';
import ResultHero from '../ResultHero';
import SkipStrip from './SkipStrip';
import { CHECKS, CUSTOMER, FRESH_NOTE, OFFER, PREVIOUS_CYCLE, SKIPPED, START_STAGE } from './const';
import { styles } from './styles';

/** Repeat loan demo (196): eligibility for cycle 2, stages 1, 3 and 4 skipped. The live screen is ApiRepeatLoan. */
const DemoRepeatLoan = () => {
  const navigation = useNavigation<any>();
  const { theme: { themeColor } } = useTheme();

  return (
    <ScreenLayout
      title="Repeat loan"
      subtitle={`${CUSTOMER.name} · ${CUSTOMER.group} · ${CUSTOMER.center}`}
      footer={
        <ActionBar
          next={`Loan application · cycle ${OFFER.cycle}`}
          actions={[{ label: 'Start repeat loan', icon: 'repeat', onPress: () => navigation.navigate(MFI_ROUTES.LOAN_APPLICATION, { repeat: true }) }]}
        />
      }>
      <NextStepCard
        title={`${CUSTOMER.name.split(' ')[0]} qualifies for ${formatINR(OFFER.limit)} · starts at stage ${START_STAGE}`}
        description="Onboarding, center and group are skipped. Start the loan application for cycle 2."
      />
      <ResultHero icon="repeat" title={`Up to ${formatINR(OFFER.limit)}`} subtitle={`Cycle ${OFFER.cycle} · ${OFFER.product}`} />

      <Card>
        <KeyValueList items={PREVIOUS_CYCLE} />
        <View style={styles.checks}>
          {CHECKS.map(label => (
            <View key={label} style={styles.check}>
              <AppIcon name="check" size={18} color={themeColor.tone.success.fg} strokeWidth={2.4} />
              <AppText variant="xs">{label}</AppText>
            </View>
          ))}
        </View>
      </Card>

      <Card style={styles.card}>
        <SkipStrip start={START_STAGE} skipped={SKIPPED.map(k => k.stage)} />
        <View style={styles.chips}>
          {SKIPPED.map(k => (
            <StatusChip key={k.stage} label={k.label} tone="neutral" icon="minus" size="sm" dashed />
          ))}
        </View>
        <AppText variant="xs" tone="muted">{FRESH_NOTE}</AppText>
      </Card>
    </ScreenLayout>
  );
};

export default DemoRepeatLoan;
