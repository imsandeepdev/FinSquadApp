import React, { useEffect, useState } from 'react';
import { AppButton, AppTextInput, BottomSheet, Callout } from '../../../../../common/components';
import { useToast } from '../../../../../common/utils/provider/toastProvider';
import { isSessionError } from '../../../../../reduxSaga/Helper/common/apiHelper';
import { MIN_PASSWORD, passwordProblem } from '../../../../../reduxSaga/Helper/auth/authHelper';
import { callState } from '../../../../../reduxSaga/Slice/common/apiStatus';
import { authRequests } from '../../../../../reduxSaga/Slice/auth/authSlice';
import { useAppDispatch, useAppSelector } from '../../../../../reduxSaga/Store';

/** Change password with the login token: this phone stays logged in, the agent's other phones are logged out. */
const PasswordSheet: React.FC<{ visible: boolean; onClose: () => void }> = ({ visible, onClose }) => {
  const toast = useToast();
  const dispatch = useAppDispatch();
  const saving = useAppSelector(s => callState(s.auth.status, 'updatePassword').loading);
  const [oldPassword, setOld] = useState('');
  const [newPassword, setNew] = useState('');
  const [error, setError] = useState<{ code: string; message: string } | null>(null);

  useEffect(() => {
    setOld('');
    setNew('');
    setError(null);
  }, [visible]);

  const problem = passwordProblem(newPassword, oldPassword);
  const wrongOld = error?.code === 'WRONG_PASSWORD';
  const weak = error?.code === 'WEAK_PASSWORD';
  const save = () =>
    dispatch(
      authRequests.updatePassword(
        { oldPassword, newPassword },
        {
          onSuccess: () => {
            toast.show('Password changed');
            onClose();
          },
          onError: e => {
            if (!isSessionError(e)) setError(e);
          },
        },
      ),
    );
  const secret = { autoCorrect: false, autoCapitalize: 'none' as const };

  return (
    <BottomSheet
      visible={visible}
      onClose={onClose}
      title="Change password"
      footer={<AppButton size="lg" title="Save password" disabled={!oldPassword || !!problem || saving} loading={saving} onPress={save} />}>
      {error && !wrongOld && !weak ? <Callout tone="danger" icon="alert" description={error.message} /> : null}
      <AppTextInput
        title="Current password"
        required
        placeholder="Current password"
        secureTextEntry
        value={oldPassword}
        onChangeText={t => {
          setOld(t);
          setError(null);
        }}
        isError={wrongOld}
        errorMessage={error?.message}
        restInputTextProps={{ ...secret, autoComplete: 'password', textContentType: 'password' }}
      />
      <AppTextInput
        title="New password"
        required
        placeholder={`At least ${MIN_PASSWORD} characters, letters and digits`}
        secureTextEntry
        value={newPassword}
        onChangeText={t => {
          setNew(t);
          setError(null);
        }}
        isError={weak || (newPassword.length >= MIN_PASSWORD && !!problem)}
        errorMessage={weak ? error?.message : problem ?? ''}
        restInputTextProps={{ ...secret, autoComplete: 'password-new', textContentType: 'newPassword' }}
      />
    </BottomSheet>
  );
};

export default PasswordSheet;
