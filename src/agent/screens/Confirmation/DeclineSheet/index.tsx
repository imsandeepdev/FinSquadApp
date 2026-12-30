import React, { useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { AppButton, AppText, AppTextInput, BottomSheet, ChipGroup } from '../../../../common/components';
import { MFI_ROUTES } from '../../../../common/utils/const';
import { responsiveSize as rs } from '../../../../common/res';
import { DeclineReason } from '../../../../reduxSaga/TypeRequest/loan';

interface Props {
  visible: boolean;
  onClose: () => void;
  /** The reasons of API 36 (code + label). */
  reasons: { code: DeclineReason; label: string }[];
  /** Borrower's first name, for the title. */
  name: string;
  loading?: boolean;
  /** false after the sanction: the terms are credit's, she can only accept or decline. */
  canChangeTerms?: boolean;
  /** API 39: application cancelled, member leaves the group. note is required for OTHER (5-300 letters). */
  onDecline: (reason: DeclineReason, note?: string) => void;
}

/** Decline sheet: reason chips, "Change terms instead" (back to the loan form) and the danger action. */
const DeclineSheet: React.FC<Props> = ({ visible, onClose, reasons, name, loading, canChangeTerms = true, onDecline }) => {
  const navigation = useNavigation<any>();
  const [reason, setReason] = useState<DeclineReason | ''>('');
  const [note, setNote] = useState('');

  useEffect(() => {
    if (visible) {
      setReason('');
      setNote('');
    }
  }, [visible]);

  const changeTerms = () => {
    onClose();
    navigation.navigate(MFI_ROUTES.LOAN_APPLICATION);
  };
  const needsNote = reason === 'OTHER';
  const ready = !!reason && (!needsNote || note.trim().length >= 5);

  return (
    <BottomSheet
      visible={visible}
      onClose={onClose}
      title={`Why is ${name} declining?`}
      footer={
        <View style={{ gap: rs(10) }}>
          <AppButton
            variant="danger"
            icon="xOct"
            title="Decline loan"
            disabled={!ready}
            loading={loading}
            onPress={() => reason && onDecline(reason, needsNote ? note.trim() : undefined)}
          />
          <AppButton variant="ghost" title="Back to KFS" onPress={onClose} />
        </View>
      }>
      <AppText variant="body" tone="muted">The application is cancelled and she leaves her group.</AppText>
      <ChipGroup options={reasons.map(r => ({ label: r.label, value: r.code }))} value={reason} onChange={v => setReason(v as DeclineReason)} />
      {needsNote ? <AppTextInput title="Reason in words" required placeholder="5 to 300 letters" value={note} onChangeText={setNote} maxLength={300} /> : null}
      {canChangeTerms ? (
        <Pressable onPress={changeTerms} hitSlop={8} style={{ alignSelf: 'center' }}>
          <AppText variant="body" bold style={{ textDecorationLine: 'underline' }}>Change terms instead</AppText>
        </Pressable>
      ) : null}
    </BottomSheet>
  );
};

export default DeclineSheet;
