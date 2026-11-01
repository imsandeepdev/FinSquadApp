import React, { useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { AppButton, AppText, BottomSheet, ChipGroup } from '../../../../components';
import { MFI_ROUTES } from '../../../../utils/const';
import { responsiveSize as rs } from '../../../../res';
import { PEOPLE } from '../../mock';
import { DECLINE_REASONS } from './const';

interface Props {
  visible: boolean;
  onClose: () => void;
  /** The borrower chose a reason and declined: the application is cancelled. */
  onDecline: (reason: string) => void;
}

/** Decline sheet (170): reason chips, "Change terms instead" (back to the loan form) and the danger action. */
const DeclineSheet: React.FC<Props> = ({ visible, onClose, onDecline }) => {
  const navigation = useNavigation<any>();
  const [reason, setReason] = useState('');
  const { name, group } = PEOPLE.sunita;

  useEffect(() => {
    if (visible) setReason('');
  }, [visible]);

  const changeTerms = () => {
    onClose();
    navigation.navigate(MFI_ROUTES.LOAN_APPLICATION);
  };

  return (
    <BottomSheet
      visible={visible}
      onClose={onClose}
      title={`Why is ${name.split(' ')[0]} declining?`}
      footer={
        <View style={{ gap: rs(10) }}>
          <AppButton variant="danger" icon="xOct" title="Decline loan" disabled={!reason} onPress={() => onDecline(reason)} />
          <AppButton variant="ghost" title="Back to KFS" onPress={onClose} />
        </View>
      }>
      <AppText variant="body" tone="muted">The application is cancelled and she leaves {group}.</AppText>
      <ChipGroup options={DECLINE_REASONS.map(r => ({ label: r, value: r }))} value={reason} onChange={setReason} />
      <Pressable onPress={changeTerms} hitSlop={8} style={{ alignSelf: 'center' }}>
        <AppText variant="body" bold style={{ textDecorationLine: 'underline' }}>Change terms instead</AppText>
      </Pressable>
    </BottomSheet>
  );
};

export default DeclineSheet;
