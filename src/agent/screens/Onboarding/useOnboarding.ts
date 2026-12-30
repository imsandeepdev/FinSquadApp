import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigation } from '@react-navigation/native';
import { useStore } from 'react-redux';
import { useToast } from '../../../common/utils/provider/toastProvider';
import { hasCode, isSessionError } from '../../../reduxSaga/Helper/common/apiHelper';
import { errorFields, nextTarget, routeForError, targetForError } from '../../../reduxSaga/Helper/onboarding/onboardingHelper';
import { VersionedForm, formOpened } from '../../../reduxSaga/Request/common/repeatSafe';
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
    (error: ApiError, quiet = false) => {
      if (isSessionError(error)) return;
      const { file, customerId } = store.getState().onboarding;
      if (hasCode(error, 'ALREADY_VERIFIED') && customerId !== null) {
        toast.show('Already verified · moving on', { tone: 'info' });
        dispatch(onboardingRequests.getCustomer(customerId, { onSuccess: res => openNext(res, 'navigate') }));
        return;
      }
      // quiet: the screen shows the message itself (useSaveErrors).
      if (!quiet) toast.show(error.message, { tone: error.status === 0 ? 'warning' : 'danger' });
      const target = targetForError(error, file);
      if (target) navigation.navigate(target.route, target.params);
    },
    [toast, navigation, openNext, dispatch, store],
  );
};

/**
 * A refused save that is not about one input, on any form of any stage: `formError` is drawn by <SaveError> above the Save button
 * (it stays in view and stays until the next save), and no toast repeats it. No internet, an error that opens another screen, or one
 * the screen already shows at its input (`atInput`): the toast, as before.
 */
export const useFormError = () => {
  const onApiError = useApiError();
  const [formError, setFormError] = useState<ApiError | null>(null);
  const report = useCallback(
    (e: ApiError, atInput = !!e.fields) => {
      const stays = !atInput && e.status !== 0 && !isSessionError(e) && !routeForError(e) && !hasCode(e, 'ALREADY_VERIFIED');
      setFormError(stays ? e : null);
      onApiError(e, stays);
    },
    [onApiError],
  );
  const clearFormError = useCallback(() => setFormError(null), []);
  return { formError, report, clearFormError };
};

/**
 * The one way the onboarding forms show a refused save, so the agent sees where the problem is:
 * - a problem of one input: that input turns red with the message under it (`fieldError(key)`);
 * - anything else: useFormError's card above Save.
 * Typing again clears both. `values` are the form's values; `onError(sent)` is the save's onError, `sent` the body that was sent.
 * `blame(fields)` marks inputs found out later (the customer the error points at was read).
 */
export const useSaveErrors = (values: object) => {
  const { formError, report, clearFormError } = useFormError();
  const [fields, setFields] = useState<Record<string, string>>({});
  const clearErrors = useCallback(() => {
    setFields({});
    clearFormError();
  }, [clearFormError]);
  const text = JSON.stringify(values);
  useEffect(clearErrors, [text, clearErrors]);
  const onError = useCallback(
    (sent: object) => (e: ApiError) => {
      const found = errorFields(e, sent);
      setFields(found);
      report(e, Object.keys(found).length > 0);
    },
    [report],
  );
  return { fieldError: (key: string) => fields[key] || '', formError, clearErrors, dismiss: clearFormError, onError, blame: setFields };
};

/**
 * The version a form had when the agent opened it, sent with its save as X-Base-Version (12, 13, 14, 18): the server then refuses
 * to overwrite what someone else changed meanwhile (409 VERSION_CONFLICT) instead of losing it silently.
 */
export const useBaseVersion = (file: CustomerFile | null | undefined, form: VersionedForm) => {
  const id = file?.customer.id;
  // Taken once, when the file is first there: a later refresh of the file does not refresh what the agent sees in the form.
  const atOpen = useRef<{ id: number; version?: string } | undefined>(undefined);
  if (id !== undefined && atOpen.current?.id !== id) atOpen.current = { id, version: file?.versions?.[form] };
  useEffect(() => {
    if (atOpen.current) formOpened(atOpen.current.id, form, atOpen.current.version);
  }, [id, form]);
};
