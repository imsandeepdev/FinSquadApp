import React from 'react';
import { View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import {
  ActionBar, AppButton, AppIcon, AppText, Card, NextStepCard, ProgressAvatar, ScreenLayout, SectionCard, StatusChip, Timeline,
} from '../../../../components';
import { useTheme } from '../../../../utils/provider/themeProvider';
import { useToast } from '../../../../utils/provider/toastProvider';
import { MFI_ROUTES } from '../../../../utils/const';
import { maskMobile } from '../../../../utils/format';
import { CUSTOMER, stepSubtitle } from '../const';
import { CONSENT_STEP, FACTS, JOURNEY, STEPS } from './const';
import JourneyChain from './JourneyChain';
import { styles } from './styles';

const CustomerOnboardingScreen = () => {
  const navigation = useNavigation<any>();
  const { theme: { themeColor: c } } = useTheme();
  const toast = useToast();
  const done = STEPS.filter(step => step.status === 'done').length;
  const facts = [{ icon: 'phone' as const, text: maskMobile(CUSTOMER.mobile) }, ...FACTS];

  return (
    <ScreenLayout
      title="Customer onboarding"
      subtitle={stepSubtitle(`${CUSTOMER.name} · ${CUSTOMER.id}`)}
      headerRight={[{ icon: 'pen', onPress: () => navigation.navigate(MFI_ROUTES.NEW_CUSTOMER) }, { icon: 'more', onPress: () => toast.show('More options coming soon', { tone: 'info' }) }]}
      footer={
        <ActionBar
          next="Step 3 of 6 · Aadhaar KYC & live photo"
          hint="Needs internet · the OTP goes to the Aadhaar mobile"
          actions={[{ label: 'Verify Aadhaar', icon: 'fingerprint', onPress: () => navigation.navigate(MFI_ROUTES.AADHAAR_KYC) }]}
        />
      }>
      <NextStepCard
        title="Verify the customer's Aadhaar"
        description="Step 3 of 6: check her identity (KYC = Know Your Customer) with Aadhaar, then take a live photo for the face match."
        progress={{ done, total: STEPS.length, label: `${done} of ${STEPS.length} onboarding steps done` }}
      />
      <Card>
        <View style={styles.head}>
          <ProgressAvatar name={CUSTOMER.name} step={1} size={56} />
          <View style={styles.headText}>
            <AppText variant="h" numberOfLines={1}>{CUSTOMER.name}</AppText>
            <AppText variant="xs" tone="muted" num numberOfLines={1}>
              {`${CUSTOMER.id} · ${CUSTOMER.village} · ${CUSTOMER.capturedOn}`}
            </AppText>
          </View>
          <StatusChip label="KYC" tone="info" icon="activity" />
        </View>
        <View style={styles.facts}>
          {facts.map(f => (
            <View key={f.text} style={styles.fact}>
              <AppIcon name={f.icon} size={16} color={c.textMuted} />
              <AppText variant="sm" num numberOfLines={1} style={styles.factText}>{f.text}</AppText>
            </View>
          ))}
        </View>
        <View style={styles.chain}>
          <JourneyChain items={JOURNEY} />
        </View>
      </Card>

      <SectionCard title="Onboarding" icon="activity" titleStyle="bold" meta={`${done} of ${STEPS.length} done`}>
        <Timeline
          items={STEPS.map((step, i) =>
            step.status === 'current'
              ? { ...step, right: <StatusChip label="Now" tone="info" icon="activity" size="sm" /> }
              : i === CONSENT_STEP
                ? { ...step, right: <AppButton variant="ghost" size="sm" title="Review" onPress={() => navigation.navigate(MFI_ROUTES.CONSENT)} /> }
                : step,
          )}
        />
      </SectionCard>
    </ScreenLayout>
  );
};

export default CustomerOnboardingScreen;
