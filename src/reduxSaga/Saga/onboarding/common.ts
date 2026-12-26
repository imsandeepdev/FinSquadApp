/** Onboarding sagas · shared: the open customer, storing its file, consents, refreshing after errors. */
import { PayloadAction } from '@reduxjs/toolkit';
import { call, put, select } from 'redux-saga/effects';
import { missingConsents, OTP_VERIFY_CONSENTS } from '../../Helper/master/masterHelper';
import { isCustomerFile } from '../../Helper/onboarding/onboardingHelper';
import { onboardingApi } from '../../Request/onboarding';
import { masterRequests } from '../../Slice/master/masterSlice';
import { onboardingActions, OnboardingApiKey, onboardingRequests } from '../../Slice/onboarding/onboardingSlice';
import type { RootState } from '../../Store';
import { ApiError, ApiRequestAction } from '../../TypeRequest/common/apiTypes';
import { ConsentGiven } from '../../TypeRequest/onboarding';
import { CustomerFile } from '../../TypeRequest/onboarding';
import { clientError, runApi } from '../common/apiSaga';

/** The open customer's id (from 5 or getCustomer); calls 7 to 16 need it. */
export function* customerId() {
  const id: number | null = yield select((s: RootState) => s.onboarding.customerId);
  if (id === null) throw clientError('NO_CUSTOMER', 'Open the customer again and retry.');
  return id;
}

/** Store the returned customer file; should an answer not be a file, fetch it. */
export function* storeFile(data: unknown, id: number) {
  const file: CustomerFile = isCustomerFile(data) ? data : yield call(onboardingApi.getCustomer, id);
  yield put(onboardingActions.fileLoaded(file));
  return file;
}

/** Saves that only need the customer id and a body, and return the customer file (11, 12, 13, 15). */
export const fileSave = <P>(key: OnboardingApiKey, api: (id: number, payload: P) => Promise<unknown>) =>
  function* (action: ApiRequestAction<P, CustomerFile>) {
    yield* runApi(onboardingActions, key, action.meta, function* () {
      const id: number = yield* customerId();
      const res: unknown = yield call(api, id, action.payload);
      return (yield* storeFile(res, id)) as CustomerFile;
    });
  };

/** The doc: send only when every required consent is ticked (saves an OTP attempt and a round trip). */
export const requireConsents = (given: ConsentGiven[], required: typeof OTP_VERIFY_CONSENTS) => {
  if (missingConsents(given, required).length) throw clientError('CONSENT_REQUIRED', 'Tick every consent first.');
};

/** CONSENT_VERSION_STALE (8, 9): the doc says call API 6 again so the screen shows the new text. */
export function* refreshStaleConsents({ payload }: PayloadAction<{ key: OnboardingApiKey; error: ApiError }>) {
  if (payload.error.code === 'CONSENT_VERSION_STALE') yield put(masterRequests.fetchConsentTexts());
  // 10: that verification is gone or already used; a new Aadhaar OTP (9) is needed.
  if (payload.error.code === 'VERIFICATION_NOT_FOUND' || payload.error.code === 'VERIFICATION_NOT_PENDING') {
    yield put(onboardingActions.aadhaarOtpSent(null));
  }
}

/** The customer moved on (another phone, the panel): what the screen shows is out of date. */
export const STALE_FILE_CODES = [
  'APPLICATION_SUBMITTED', 'APPLICATION_STARTED', 'STATE_CHANGED', 'IDENTITY_LOCKED', 'FIELD_NOT_EDITABLE',
  'DOCUMENT_TYPE_UNKNOWN', 'DOCUMENT_REVIEWED', 'DOCUMENT_NOT_FOUND',
];

/** Reads the customer file again after such an error. Also used by the loan and center sagas. */
export function* refreshStaleFile({ payload }: PayloadAction<{ key: string; error: ApiError }>) {
  if (payload.key === 'getCustomer' || !STALE_FILE_CODES.includes(payload.error.code)) return;
  const id: number | null = yield select((s: RootState) => s.onboarding.customerId);
  if (id !== null) yield put(onboardingRequests.getCustomer(id));
}
