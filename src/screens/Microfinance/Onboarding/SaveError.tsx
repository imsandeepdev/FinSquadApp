import React from 'react';
import { useNavigation } from '@react-navigation/native';
import { Callout } from '../../../components';
import { existingCustomerId } from '../../../reduxSaga/Helper/onboarding/onboardingHelper';
import { ApiError } from '../../../reduxSaga/TypeRequest/common/apiTypes';
import { MFI_ROUTES } from '../../../utils/const';

/**
 * A refused save that is not about one input (useSaveErrors' `formError`): the server's words above the Save button.
 * "Already your customer, with another mobile or PAN" also offers that customer's file.
 */
const SaveError: React.FC<{ error: ApiError; onClose?: () => void }> = ({ error, onClose }) => {
  const navigation = useNavigation<any>();
  const existing = existingCustomerId(error);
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
