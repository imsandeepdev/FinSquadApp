import React, { useEffect, useRef, useState } from 'react';
import { View } from 'react-native';
import { AppButton, AppDropdown, AppIcon, AppText, AppTextInput, BottomSheet, Card, KeyValueList, StatusChip } from '../../../../../common/components';
import { useTheme } from '../../../../../common/utils/provider/themeProvider';
import {
  ACCOUNT_TYPES, DEFAULT_ACCOUNT, DEFAULT_IFSC, IFSC_BRANCH, IFSC_PATTERN, MATCH_PERCENT, NAME_AT_BANK, REQUIRED_PERCENT,
} from './const';
import { styles } from './styles';

interface Props {
  visible: boolean;
  onClose: () => void;
  /** KYC name of the customer whose payout failed. */
  name: string;
  /** Penny drop passed: operations can retry the payout. */
  onVerified: () => void;
}

/** S43 from S94 (mockup 184): fix the customer's own bank account after a name mismatch. */
const UpdateBank: React.FC<Props> = ({ visible, onClose, name, onVerified }) => {
  const { theme: { themeColor } } = useTheme();
  const [ifsc, setIfsc] = useState(DEFAULT_IFSC);
  const [accountType, setAccountType] = useState(ACCOUNT_TYPES[0]);
  const [account, setAccount] = useState(DEFAULT_ACCOUNT);
  const [verifying, setVerifying] = useState(false);

  const ifscValid = IFSC_PATTERN.test(ifsc);
  const accountValid = account.length >= 9;

  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);

  const verify = () => {
    setVerifying(true);
    timer.current = setTimeout(() => {
      setVerifying(false);
      onVerified();
      onClose();
    }, 900);
  };

  return (
    <BottomSheet
      visible={visible}
      onClose={onClose}
      title={`Update bank · ${name}`}
      meta={<StatusChip label="Failed" tone="danger" icon="alert" size="sm" />}
      footer={
        <>
          <AppButton variant="primary" size="lg" icon="bank" title="Verify account" loading={verifying} disabled={!ifscValid || !accountValid} onPress={verify} />
          <AppButton variant="ghost" size="lg" title="Cancel" onPress={onClose} />
        </>
      }>
      <Card variant="well">
        <KeyValueList
          items={[
            { label: 'Name at bank', value: NAME_AT_BANK },
            { label: 'KYC name', value: name },
            { label: 'Match', value: `${MATCH_PERCENT}% · needs ${REQUIRED_PERCENT}%`, tone: 'danger', bold: true },
          ]}
        />
      </Card>

      <View style={styles.fields}>
        <View style={styles.twoCols}>
          <View style={styles.col}>
            <AppTextInput
              title="IFSC"
              required
              value={ifsc}
              onChangeText={t => setIfsc(t.toUpperCase())}
              maxLength={11}
              autoCapitalize="characters"
              verified={ifscValid}
              isError={ifsc.length === 11 && !ifscValid}
              errorMessage="Check the IFSC"
            />
          </View>
          <View style={styles.col}>
            <AppDropdown title="Account type" value={accountType} options={ACCOUNT_TYPES} onSelect={setAccountType} />
          </View>
        </View>
        <AppTextInput
          title="Account number"
          required
          value={account}
          onChangeText={setAccount}
          keyboardType="default"
          maxLength={18}
          helperText={ifscValid ? IFSC_BRANCH[ifsc] : undefined}
          helperTone="success"
        />
      </View>

      <View style={styles.note}>
        <AppIcon name="info" size={16} color={themeColor.textMuted} />
        <AppText variant="caption" tone="muted">Her own account only · ₹1 penny drop checks the name</AppText>
      </View>
    </BottomSheet>
  );
};

export default UpdateBank;
