import React, { useState } from 'react';
import { View } from 'react-native';
import { StackActions, useNavigation } from '@react-navigation/native';
import { ActionBar, AppIcon, AppText, AppTextInput, Card, KeyValueList, NextStepCard, ScreenLayout, SegmentedControl } from '../../../../common/components';
import { useTheme } from '../../../../common/utils/provider/themeProvider';
import { useToast } from '../../../../common/utils/provider/toastProvider';
import { MFI_ROUTES } from '../../../../common/utils/const';
import { formatINR } from '../../../../common/utils/format';
import { TOTAL_STAGES, stageProps } from '../../const';
import Steps from './Steps';
import { MANDATE, MAX_DEBIT, MandateType, TYPE_COPY, TYPE_OPTIONS, UPI_ID, UPI_PATTERN } from './const';
import { styles } from './styles';

/** S49 repayment mandate (stage 8, mockup 179): UPI AutoPay or e-NACH, link sent, waiting for the customer. */
const MandateScreen = () => {
  const navigation = useNavigation<any>();
  const toast = useToast();
  const { theme: { themeColor } } = useTheme();
  const [type, setType] = useState<MandateType>('upi');
  const [upiId, setUpiId] = useState(UPI_ID);
  const copy = TYPE_COPY[type];
  const upiValid = UPI_PATTERN.test(upiId);
  const upiFilled = upiId.length > 0;

  const resend = () => {
    toast.show('Mandate link resent by SMS');
    navigation.dispatch(StackActions.popTo(MFI_ROUTES.PRE_DISBURSEMENT, { repaymentMode: 'autopay' }, { merge: true }));
  };

  return (
    <ScreenLayout
      title="Set up autopay"
      subtitle={`Step 8 of ${TOTAL_STAGES} · ${MANDATE.borrower.name} · ${MANDATE.borrower.appId}`}
      stage={stageProps(8)}
      footer={
        <ActionBar
          next="Pre-disbursement checklist"
          hint={type === 'upi' && !upiValid ? 'Enter a valid UPI ID to send the link' : undefined}
          actions={[
            { label: 'Open on this phone', icon: 'link', onPress: () => toast.show('The mandate page opens in the customer’s browser (demo)', { tone: 'info' }) },
            {
              label: 'Resend link to customer',
              icon: 'send',
              disabled: type === 'upi' && !upiValid,
              onPress: resend,
            },
          ]}
        />
      }>
      {type === 'upi' && !upiValid ? (
        <NextStepCard title="Enter a valid UPI ID" description="The mandate link goes out once the UPI ID is right." />
      ) : (
        <NextStepCard
          state="waiting"
          who="Customer"
          title={`${MANDATE.borrower.name.split(' ')[0]} approves the autopay link`}
          description={`Link sent ${MANDATE.linkSentAt}. Resend it if she has not got it. Autopay debits her account on each due date: UPI AutoPay via her UPI app, e-NACH via her bank.`}
        />
      )}
      <View style={styles.group}>
        <AppText variant="sm" bold tone="muted">Mandate type</AppText>
        <SegmentedControl options={TYPE_OPTIONS} value={type} onChange={v => setType(v as MandateType)} />
        <AppText variant="xs" tone="muted">{copy.hint}</AppText>
      </View>

      {type === 'upi' ? (
        <AppTextInput
          title="Customer UPI ID"
          required
          placeholder="name@bank"
          value={upiId}
          onChangeText={setUpiId}
          autoCapitalize="none"
          isError={upiFilled && !upiValid}
          errorMessage="Enter a valid UPI ID, like name@bank"
          helperText={upiValid ? `Name at bank: ${MANDATE.nameAtBank} ✓` : undefined}
          helperTone="success"
        />
      ) : null}

      <Card>
        <KeyValueList
          items={[
            { label: 'Max debit', value: `${formatINR(MAX_DEBIT)} / month` },
            { label: 'Account', value: MANDATE.account },
            { label: 'First debit', value: MANDATE.firstDebit },
            { label: 'Ends', value: MANDATE.ends },
          ]}
        />
      </Card>

      <Card>
        <Steps
          steps={[
            { label: `Link sent ${MANDATE.linkSentAt}`, status: 'done' },
            { label: copy.approves, status: 'current' },
            { label: 'Active', status: 'pending' },
          ]}
        />
      </Card>

      <View style={styles.info}>
        <AppIcon name="info" size={18} color={themeColor.textMuted} />
        <AppText variant="xs" tone="muted" style={styles.infoText}>{copy.info}</AppText>
      </View>
    </ScreenLayout>
  );
};

export default MandateScreen;
