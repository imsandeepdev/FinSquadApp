import React from 'react';
import { View } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import {
  ActionBar, AppIcon, AppText, Callout, Card, Gauge, Reveal, ScreenLayout, SectionCard, StatusChip,
} from '../../../../components';
import { useTheme } from '../../../../utils/provider/themeProvider';
import { MFI_ROUTES } from '../../../../utils/const';
import { TABS, goToTab } from '../../const';
import { CUSTOMER, stepSubtitle } from '../const';
import OnboardingSteps from '../OnboardingSteps';
import Stats from './Stats';
import { BUREAU, INELIGIBLE, guardrails } from './const';
import { styles } from './styles';

/** Route params (all optional): `scenario` = 'eligible' (default) | 'ineligible'. */
const CreditCheckScreen = () => {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const { theme: { themeColor: c } } = useTheme();

  const eligible = route.params?.scenario !== 'ineligible';
  const bureau = BUREAU[eligible ? 'eligible' : 'ineligible'];
  const tone = eligible ? 'success' : 'danger';

  const hint = (
    <View style={styles.hint}>
      <AppIcon name={eligible ? 'checkCircle' : 'xCircle'} size={14} color={c.tone[tone].fg} />
      <AppText variant="xs" tone="muted" style={styles.hintText}>
        {'KYC verified · '}
        <AppText variant="xs" bold num>{CUSTOMER.id}</AppText>
        {eligible ? (
          <>
            {' · Draft '}
            <AppText variant="xs" bold num>{CUSTOMER.appId}</AppText>
            {' opened'}
          </>
        ) : (
          ' · no application opened'
        )}
      </AppText>
    </View>
  );

  return (
    <ScreenLayout
      title="Credit check"
      subtitle={stepSubtitle(`${CUSTOMER.name} · ${CUSTOMER.id}`)}
      banner={<OnboardingSteps current={eligible ? 6 : 4} failed={!eligible} />}
      footer={
        <ActionBar
          next={eligible ? 'Step 2 of 10 · Loan application' : undefined}
          hint={hint}
          actions={
            eligible
              ? [
                  { label: 'Back to customers', onPress: () => goToTab(navigation, TABS.CUSTOMERS) },
                  {
                    label: 'Continue to application',
                    icon: 'arrowRight',
                    onPress: () => navigation.navigate(MFI_ROUTES.APPLICATION_HUB, { progress: 'apply' }),
                  },
                ]
              : [{ label: 'Back to customers', onPress: () => goToTab(navigation, TABS.CUSTOMERS) }]
          }
        />
      }>
      <Card>
        <Gauge score={bureau.score} />
      </Card>
      <Stats bureau={bureau} />
      {eligible ? null : <Callout tone="danger" icon="xOct" title={INELIGIBLE.title} description={INELIGIBLE.description} />}
      <SectionCard
        title="Microfinance guardrails"
        icon={eligible ? 'checkCircle' : 'xCircle'}
        titleStyle="bold"
        meta={<StatusChip label={eligible ? 'Eligible' : 'Not eligible'} tone={tone} icon={eligible ? 'checkCircle' : 'xOct'} size="sm" />}>
        <View style={styles.rows}>
          {guardrails(bureau).map((g, i) => (
            <Reveal key={g.text} index={i + 3}>
              <View style={styles.row}>
                <AppIcon name={g.ok ? 'check' : 'x'} size={18} color={c.tone[g.ok ? 'success' : 'danger'].fg} strokeWidth={2.4} />
                <AppText variant="sm" style={styles.rowText}>
                  {g.text}
                  {g.note ? <AppText variant="sm" tone="muted">{` ${g.note}`}</AppText> : null}
                </AppText>
              </View>
            </Reveal>
          ))}
        </View>
      </SectionCard>
    </ScreenLayout>
  );
};

export default CreditCheckScreen;
