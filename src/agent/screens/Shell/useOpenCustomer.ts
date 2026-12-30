import { useState } from 'react';
import { useNavigation } from '@react-navigation/native';
import { useToast } from '../../../common/utils/provider/toastProvider';
import { targetForCustomer } from '../../../reduxSaga/Helper/customers/customersHelper';
import { nextTarget } from '../../../reduxSaga/Helper/onboarding/onboardingHelper';
import { CustomerFile } from '../../../reduxSaga/TypeRequest/onboarding';
import { onboardingRequests } from '../../../reduxSaga/Slice/onboarding/onboardingSlice';
import { useAppDispatch, useAppSelector } from '../../../reduxSaga/Store';
import { CustomerListItem } from '../../../reduxSaga/TypeRequest/customers/customersTypes';

/** Tapping a customer card (or a Home activity row, openById): loads the customer's file, then opens the screen the server names for it. `opening` is the one being loaded. */
export const useOpenCustomer = () => {
  const navigation = useNavigation<any>();
  const toast = useToast();
  const dispatch = useAppDispatch();
  const [opening, setOpening] = useState<number | null>(null);
  // From the slice, not only the callbacks: they do not run once the agent has left this screen, and "Opening…" must not stay.
  const loading = useAppSelector(s => !!s.onboarding.status.getCustomer?.loading);
  const load = (id: number, target: (file: CustomerFile) => { route: string; params?: object }) => {
    setOpening(id);
    dispatch(onboardingRequests.getCustomer(id, {
      onSuccess: file => {
        setOpening(null);
        const { route, params } = target(file);
        navigation.navigate(route, params);
      },
      onError: e => {
        setOpening(null);
        toast.show(e.message, { tone: 'danger' });
      },
    }));
  };
  const open = (item: CustomerListItem) => load(item.id, file => targetForCustomer(item, file));
  /** Only the id (Home's activity): the file's next step. */
  const openById = (id: number) => load(id, nextTarget);
  /** Her file, then one given screen (a notification's "Application status"). */
  const openAt = (id: number, route: string) => load(id, () => ({ route }));
  return { open, openById, openAt, opening: loading ? opening : null };
};
