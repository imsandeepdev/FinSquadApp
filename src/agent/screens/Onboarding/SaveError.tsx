import React from 'react';
import { View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { AppButton, Callout } from '../../../common/components';
import { responsiveSize as rs } from '../../../common/res';
import { existingCustomerId } from '../../../reduxSaga/Helper/onboarding/onboardingHelper';
import { VersionedForm, formOpened } from '../../../reduxSaga/Request/common/repeatSafe';
import { onboardingRequests } from '../../../reduxSaga/Slice/onboarding/onboardingSlice';
import { useAppDispatch, useAppSelector } from '../../../reduxSaga/Store';
import { ApiError } from '../../../reduxSaga/TypeRequest/common/apiTypes';
import { useToast } from '../../../common/utils/provider/toastProvider';
import { MFI_ROUTES } from '../../../common/utils/const';

/**
 * A refused save that is not about one input (useSaveErrors' `formError`): the server's words above the Save button.
 * "Already your customer, with another mobile or PAN" also offers that customer's file.
 * 409 VERSION_CONFLICT (someone else changed this form on the server meanwhile; nothing was saved): the officer decides.
 * "Keep mine" makes the server's version the base, so the next Save goes through; "Discard mine" reads the file again and leaves.
 */
const SaveError: React.FC<{ error: ApiError; onClose?: () => void }> = ({ error, onClose }) => {
  const navigation = useNavigation<any>();
  const dispatch = useAppDispatch();
  const toast = useToast();
  const customerId = useAppSelector(s => s.onboarding.file?.customer.id);
  const existing = existingCustomerId(error);

  if (error.code === 'VERSION_CONFLICT' && customerId !== undefined) {
    const { section, version } = (error.data ?? {}) as { section?: VersionedForm; version?: string };
    const keepMine = () => {
      if (section) formOpened(customerId, section, version);
      toast.show('Your entries are kept. Tap Save again.', { tone: 'info' });
      onClose?.();
    };
    const discardMine = () => {
      dispatch(onboardingRequests.getCustomer(customerId));
      navigation.goBack();
    };
    return (
      <Callout
        tone="warning"
        icon="alert"
        title="Changed by someone else"
        description="This form was changed on the server after you opened it. Nothing is saved yet. Keep what you typed, or take what is on the server.">
        <View style={{ flexDirection: 'row', gap: rs(8), marginTop: rs(6) }}>
          <AppButton size="sm" variant="tonal" title="Keep mine" onPress={keepMine} />
          <AppButton size="sm" variant="secondary" title="Discard mine" onPress={discardMine} />
        </View>
      </Callout>
    );
  }

  return (
    <Callout
      tone="danger"
      icon="alert"
      title={existing ? 'Already your customer' : 'Not saved'}
      description={error.message}
      onClose={onClose}
      action={existing ? { label: 'Open that customer', onPress: () => navigation.navigate(MFI_ROUTES.CUSTOMER_ONBOARDING, { customerId: existing }) } : undefined}
    />
  );
};

export default SaveError;
