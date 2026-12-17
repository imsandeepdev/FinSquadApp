import { useCallback } from 'react';
import { useNavigation } from '@react-navigation/native';
import { MFI_ROUTES } from '../../../utils/const';
import { useToast } from '../../../utils/provider/toastProvider';
import { hasCode, isSessionError } from '../../../reduxSaga/Helper/apiHelper';
import { nextRoute, routeForError } from '../../../reduxSaga/Helper/onboardingHelper';
import { callState } from '../../../reduxSaga/Slice/apiStatus';
import { OnboardingApiKey, onboardingRequests } from '../../../reduxSaga/Slice/onboardingSlice';
import { useAppDispatch, useAppSelector } from '../../../reduxSaga/Store';
import { ApiError } from '../../../reduxSaga/TypeRequest';

/** The open customer's file (API 5 / GET customer) and the state of each onboarding call. */
export const useOnboarding = () => {
  const dispatch = useAppDispatch();
  const file = useAppSelector(s => s.onboarding.file);
  const status = useAppSelector(s => s.onboarding.status);
  const call = useCallback((key: OnboardingApiKey) => callState(status, key), [status]);
  return { dispatch, file, customer: file?.customer ?? null, customerId: file?.customer.id ?? null, call };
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
  const dispatch = useAppDispatch();
  const customerId = useAppSelector(s => s.onboarding.customerId);
  return useCallback(
    (error: ApiError) => {
      if (isSessionError(error)) return;
      if (hasCode(error, 'ALREADY_VERIFIED') && customerId !== null) {
        toast.show('Already verified · moving on', { tone: 'info' });
        dispatch(onboardingRequests.getCustomer(customerId, { onSuccess: file => navigation.navigate(nextRoute(file)) }));
        return;
      }
      toast.show(error.message, { tone: error.status === 0 ? 'warning' : 'danger' });
      const route = routeForError(error);
      if (route) navigation.navigate(route, route === MFI_ROUTES.NEW_CUSTOMER ? { edit: true } : undefined);
    },
    [toast, navigation, dispatch, customerId],
  );
};
