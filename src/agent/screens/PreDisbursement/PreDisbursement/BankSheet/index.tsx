import React, { useEffect, useState } from 'react';
import { View } from 'react-native';
import { AppButton, AppText, AppTextInput, BottomSheet, Callout, SegmentedControl } from '../../../../../common/components';
import { useToast } from '../../../../../common/utils/provider/toastProvider';
import { isSessionError } from '../../../../../reduxSaga/Helper/common/apiHelper';
import { bankErrors } from '../../../../../reduxSaga/Helper/payout/payoutHelper';
import { payoutRequests } from '../../../../../reduxSaga/Slice/payout/payoutSlice';
import { BankAccount, BankAccountBody } from '../../../../../reduxSaga/TypeRequest/payout';
import { usePayoutApi } from '../../../useStageApi';
import { responsiveSize as rs } from '../../../../../common/res';

interface Props {
  visible: boolean;
  onClose: () => void;
  customerName: string;
  /** Name match percentage an account needs. */
  nameMatchNeeded: number;
}

const TYPES = [{ label: 'Savings', value: 'Savings' }, { label: 'Current', value: 'Current' }];

/** The customer's own bank account (48), checked by sending ₹1. The number is typed twice and kept nowhere on the phone. */
const BankSheet: React.FC<Props> = ({ visible, onClose, customerName, nameMatchNeeded }) => {
  const toast = useToast();
  const { dispatch, call } = usePayoutApi();
  const saving = call('addBankAccount').loading;
  const blank: BankAccountBody = { accountNumber: '', ifsc: '', accountHolderName: customerName, accountType: 'Savings' };
  const [form, setForm] = useState(blank);
  const [again, setAgain] = useState('');
  const [tried, setTried] = useState(false);
  const [failed, setFailed] = useState<BankAccount | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    setForm(blank);
    setAgain('');
    setTried(false);
    setFailed(null);
    setError('');
    // A fresh form each time it opens or closes: the number must not stay in memory.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible]);

  const patch = (p: Partial<BankAccountBody>) => {
    setForm(f => ({ ...f, ...p }));
    setFailed(null);
    setError('');
  };
  const errors = bankErrors(form, again);
  const show = (k: keyof typeof errors) => (tried ? errors[k] : '');

  const save = () => {
    setTried(true);
    if (Object.values(errors).some(Boolean)) return;
    setFailed(null);
    setError('');
    dispatch(
      payoutRequests.addBankAccount(
        { ...form, accountHolderName: form.accountHolderName.trim() },
        {
          onSuccess: res => {
            // 200 also when the account did not pass.
            if (res.result.status === 'Verified') {
              toast.show(`₹1 checked · ${res.result.bankName} ••${res.result.last4}`);
              onClose();
            } else setFailed(res.result);
          },
          onError: e => {
            if (!isSessionError(e)) setError(e.message);
          },
        },
      ),
    );
  };

  return (
    <BottomSheet
      visible={visible}
      onClose={onClose}
      title="Customer’s bank account"
      footer={
        <>
          <AppText variant="xs" tone="muted" align="center">₹1 is sent to check the name on the account</AppText>
          <AppButton size="lg" icon="shieldCheck" title="Check the account" loading={saving} disabled={saving} onPress={save} />
        </>
      }>
      <View style={{ gap: rs(4) }}>
        {failed ? (
          <Callout
            tone="danger"
            icon="xCircle"
            title={failed.problem ?? 'This account did not pass'}
            description={
              failed.failureReason === 'VENDOR_ERROR'
                ? 'The bank did not answer. Try the same account again.'
                : failed.beneficiaryName
                ? `Name at the bank: ${failed.beneficiaryName} · match ${failed.nameMatchScore ?? 0}%, needs ${nameMatchNeeded}%. Use her own account.`
                : 'Take another account of the customer.'
            }
          />
        ) : null}
        {error ? <Callout tone="danger" icon="alert" description={error} /> : null}
        <AppTextInput
          title="Account number"
          required
          placeholder="9 to 18 digits"
          keyboardType="number-pad"
          maxLength={18}
          secureTextEntry
          value={form.accountNumber}
          onChangeText={t => patch({ accountNumber: t.replace(/\D/g, '') })}
          isError={!!show('accountNumber')}
          errorMessage={show('accountNumber')}
          restInputTextProps={{ autoComplete: 'off', textContentType: 'none' }}
        />
        <AppTextInput
          title="Account number again"
          required
          placeholder="Type it once more"
          keyboardType="number-pad"
          maxLength={18}
          value={again}
          onChangeText={t => setAgain(t.replace(/\D/g, ''))}
          isError={!!show('again')}
          errorMessage={show('again')}
          restInputTextProps={{ autoComplete: 'off', textContentType: 'none' }}
        />
        <AppTextInput
          title="IFSC"
          required
          placeholder="SBIN0001234"
          autoCapitalize="characters"
          maxLength={11}
          value={form.ifsc}
          onChangeText={t => patch({ ifsc: t.toUpperCase().replace(/[^A-Z0-9]/g, '') })}
          isError={!!show('ifsc')}
          errorMessage={show('ifsc')}
        />
        <AppTextInput
          title="Name on the account"
          required
          placeholder="As in the passbook"
          maxLength={200}
          value={form.accountHolderName}
          onChangeText={t => patch({ accountHolderName: t })}
          isError={!!show('accountHolderName')}
          errorMessage={show('accountHolderName')}
          helperText="Only the customer’s own account is accepted"
        />
        <View style={{ marginTop: rs(12) }}>
          <SegmentedControl options={TYPES} value={form.accountType} onChange={v => patch({ accountType: v as BankAccountBody['accountType'] })} />
        </View>
      </View>
    </BottomSheet>
  );
};

export default BankSheet;
