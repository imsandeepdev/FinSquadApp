import React, { useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { ActionBar, AppText, Callout, Card, KeyValueList, NextStepCard, OtpInput, ScreenLayout, SectionCard, StatusChip } from '../../../../common/components';
import { useToast } from '../../../../common/utils/provider/toastProvider';
import { maskMobile } from '../../../../common/utils/format';
import { TABS, TOTAL_STAGES, goToTab, stageProps } from '../../const';
import { useOtpCheck } from '../../Confirmation/useOtpCheck';
import { BORROWER, CHANGED_TERMS, OTP_SECONDS, SAME_TERMS } from './const';
import { styles } from './styles';

/** S89 revised KFS (stage 8, mockup 177): the customer re-accepts v2 with an OTP after a lower sanction. */
const RevisedKfsScreen = () => {
  const navigation = useNavigation<any>();
  const toast = useToast();
  const otpCheck = useOtpCheck();
  const { otp } = otpCheck;
  const [secs, setSecs] = useState(OTP_SECONDS);

  useEffect(() => {
    if (secs <= 0) return;
    const t = setTimeout(() => setSecs(n => n - 1), 1000);
    return () => clearTimeout(t);
  }, [secs]);

  // Back to wherever the officer opened it from (the Customers list, or the pre-disbursement checklist).
  const leave = () => (navigation.canGoBack() ? navigation.goBack() : goToTab(navigation, TABS.CUSTOMERS));
  const accept = () => {
    if (!otpCheck.check()) return;
    toast.show(`Revised KFS accepted · ${BORROWER.name}`);
    leave();
  };
  const decline = () => {
    toast.show(`Revised KFS declined · ${BORROWER.name}`, { tone: 'warning' });
    leave();
  };
  const resend = () => {
    otpCheck.reset();
    setSecs(OTP_SECONDS);
    toast.show('OTP resent by SMS', { tone: 'info' });
  };

  return (
    <ScreenLayout
      title="Re-accept the loan terms"
      subtitle={`Step 8 of ${TOTAL_STAGES} · ${BORROWER.name} · ${BORROWER.appId}`}
      stage={stageProps(8)}
      footer={
        <ActionBar
          next="Back to Customers"
          hint={otpCheck.message ?? (otp.length < 6 ? 'Enter the customer’s 6-digit OTP to accept' : 'Needs internet · language English (Hindi available)')}
          actions={[
            { label: 'Decline', variant: 'danger', onPress: decline },
            {
              label: 'Accept revised KFS',
              disabled: otp.length < 6 || otpCheck.locked,
              onPress: accept,
            },
          ]}
        />
      }>
      <NextStepCard
        title={`${BORROWER.name.split(' ')[0]} accepts the revised terms with her OTP`}
        description={`Credit sanctioned ${CHANGED_TERMS[0].now}, not ${CHANGED_TERMS[0].was}. She accepts the revised Key Fact Statement (KFS) with the OTP sent to her phone.`}
      />
      <Callout
        tone="warning"
        icon="alert"
        title="Credit approved different terms"
        description="The customer must accept the revised KFS before disbursement."
      />

      <SectionCard title="Key Fact Statement" icon="file" titleStyle="bold" meta={<StatusChip label="v2 · v1 superseded" tone="neutral" size="sm" keepCase />}>
        <KeyValueList
          items={[
            ...CHANGED_TERMS.map(t => ({ label: t.label, value: t.now, was: t.was, changed: true })),
            ...SAME_TERMS,
          ]}
        />
      </SectionCard>

      <Card>
        <View style={styles.otpHead}>
          <AppText variant="sm" bold>Customer’s OTP</AppText>
          {secs > 0 && !otpCheck.locked ? (
            <AppText variant="xs" tone="muted" num>{`+91 ${maskMobile(BORROWER.mobile)} · 0:${String(secs).padStart(2, '0')}`}</AppText>
          ) : (
            <Pressable onPress={resend} hitSlop={8}>
              <AppText variant="xs" bold style={styles.resend}>Resend OTP</AppText>
            </Pressable>
          )}
        </View>
        <OtpInput value={otp} onChange={otpCheck.onChange} state={otpCheck.failed ? 'error' : 'default'} />
      </Card>
    </ScreenLayout>
  );
};

export default RevisedKfsScreen;
