import { useState } from 'react';
import { useNavigation } from '@react-navigation/native';
import { useToast } from '../../../utils/provider/toastProvider';
import { targetForCustomer } from '../../../reduxSaga/Helper/customers/customersHelper';
import { onboardingRequests } from '../../../reduxSaga/Slice/onboarding/onboardingSlice';
import { useAppDispatch } from '../../../reduxSaga/Store';
import { CustomerListItem } from '../../../reduxSaga/TypeRequest/customers/customersTypes';

/** Tapping a customer card: loads the customer's file, then opens the screen the server names for it. `opening` is the one being loaded. */
export const useOpenCustomer = () => {
  const navigation = useNavigation<any>();
  const toast = useToast();
  const dispatch = useAppDispatch();
  const [opening, setOpening] = useState<number | null>(null);
  const open = (item: CustomerListItem) => {
    setOpening(item.id);
    dispatch(onboardingRequests.getCustomer(item.id, {
      onSuccess: file => {
        setOpening(null);
        const { route, params } = targetForCustomer(item, file);
        navigation.navigate(route, params);
      },
      onError: e => {
        setOpening(null);
        toast.show(e.message, { tone: 'danger' });
      },
    }));
  };
  return { open, opening };
};
