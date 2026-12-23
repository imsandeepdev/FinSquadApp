import { useCallback } from 'react';
import { useNavigation } from '@react-navigation/native';
import { useStore } from 'react-redux';
import { useToast } from '../../../utils/provider/toastProvider';
import { hasCode, isSessionError } from '../../../reduxSaga/Helper/common/apiHelper';
import { nextTarget, targetForError } from '../../../reduxSaga/Helper/onboarding/onboardingHelper';
import { callState } from '../../../reduxSaga/Slice/common/apiStatus';
import { OnboardingApiKey, onboardingRequests } from '../../../reduxSaga/Slice/onboarding/onboardingSlice';
import { RootState, useAppDispatch, useAppSelector } from '../../../reduxSaga/Store';
import { ApiError } from '../../../reduxSaga/TypeRequest/common/apiTypes';
import { CustomerFile } from '../../../reduxSaga/TypeRequest/onboarding';
import { leaveForm } from './hooks';

/** The open customer's file (API 5 / GET customer) and the state of each onboarding call. */
export const useOnboarding = () => {
  const dispatch = useAppDispatch();
  const file = useAppSelector(s => s.onboarding.file);
  const status = useAppSelector(s => s.onboarding.status);
  const call = useCallback((key: OnboardingApiKey) => callState(status, key), [status]);
  return { dispatch, file, customer: file?.customer ?? null, customerId: file?.customer.id ?? null, call };
};

/**
 * The one way on after a save: opens the screen the server names in `nextAction` (or the status / customer file when there is
 * none). Leaves the form by default (back to that screen when it is already open below, else in place of the form), so Back never
 * lands on a saved form.
 */
export const useOpenNext = () => {
  const navigation = useNavigation<any>();
  return useCallback(
    (file: CustomerFile | null | undefined, how: 'replace' | 'navigate' = 'replace') => {
      const { route, params } = nextTarget(file);
      if (how === 'replace') leaveForm(navigation, route, params);
      else navigation.navigate(route, params);
    },
    [navigation],
  );
};

/**
 * Default handling of a failed call: the server's message as a toast, and when the error says
 * the agent is on the wrong screen (STEP_OUT_OF_ORDER, AADHAAR_MISMATCH, BUREAU_STALE, CONSENT_EXPIRED) go there.
 * ALREADY_VERIFIED (7 to 10, e.g. done on another phone): read the file again and open its next step.
 * A 401 is already handled by the saga (Login opens).
 */
export const useApiError = () => {
  const toast = useToast();
  const navigation = useNavigation<any>();
  const openNext = useOpenNext();
  const dispatch = useAppDispatch();
  // Read when an error comes, not on every render: screens load in an effect that depends on this callback, so it must not
  // change when the file does (each load would start the next one).
  const store = useStore<RootState>();
  return useCallback(
    (error: ApiError) => {
      if (isSessionError(error)) return;
      const { file, customerId } = store.getState().onboarding;
      if (hasCode(error, 'ALREADY_VERIFIED') && customerId !== null) {
        toast.show('Already verified · moving on', { tone: 'info' });
        dispatch(onboardingRequests.getCustomer(customerId, { onSuccess: res => openNext(res, 'navigate') }));
        return;
      }
      toast.show(error.message, { tone: error.status === 0 ? 'warning' : 'danger' });
      const target = targetForError(error, file);
      if (target) navigation.navigate(target.route, target.params);
    },
    [toast, navigation, openNext, dispatch, store],
  );
};
