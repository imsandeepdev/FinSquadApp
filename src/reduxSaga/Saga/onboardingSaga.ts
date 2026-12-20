import { PayloadAction } from '@reduxjs/toolkit';
import { call, put, select, takeEvery, takeLatest, takeLeading } from 'redux-saga/effects';
import { AADHAAR_OTP_CONSENTS, missingConsents, OTP_VERIFY_CONSENTS } from '../Helper/masterHelper';
import { isCustomerFile } from '../Helper/onboardingHelper';
import { onboardingApi } from '../Request/onboardingApi';
import { masterRequests } from '../Slice/masterSlice';
import { onboardingActions, OnboardingApiKey, onboardingRequests } from '../Slice/onboardingSlice';
import type { RootState } from '../Store';
import { ApiError, ApiRequestAction } from '../TypeRequest';
import { ConsentGiven } from '../TypeRequest/onboardingTypes';
import {
  AadhaarOtpBody,
  AadhaarOtpResponse,
  AddressBody,
  CreateCustomerBody,
  CreateCustomerResponse,
  CreditCheckResponse,
  CustomerFile,
  DocumentType,
  DocumentUploadArgs,
  KycIdsBody,
  KycIdsResponse,
  LivePhotoBody,
  OtpSendResponse,
  OtpVerifyBody,
  PersonalBody,
  UpdateCustomerBody,
} from '../TypeRequest/onboardingTypes';
import { spotIfKnown } from '../../utils/location';
import { clientError, runApi } from './apiSaga';

/** The open customer's id (from 5 or getCustomer); calls 7 to 16 need it. */
export function* customerId() {
  const id: number | null = yield select((s: RootState) => s.onboarding.customerId);
  if (id === null) throw clientError('NO_CUSTOMER', 'Open the customer again and retry.');
  return id;
}

/** Store the returned customer file; should an answer not be a file, fetch it. */
function* storeFile(data: unknown, id: number) {
  const file: CustomerFile = isCustomerFile(data) ? data : yield call(onboardingApi.getCustomer, id);
  yield put(onboardingActions.fileLoaded(file));
  return file;
}

/** Saves that only need the customer id and a body, and return the customer file (11, 12, 13, 15). */
const fileSave = <P>(key: OnboardingApiKey, api: (id: number, payload: P) => Promise<unknown>) =>
  function* (action: ApiRequestAction<P, CustomerFile>) {
    yield* runApi(onboardingActions, key, action.meta, function* () {
      const id: number = yield* customerId();
      const res: unknown = yield call(api, id, action.payload);
      return (yield* storeFile(res, id)) as CustomerFile;
    });
  };

/** The doc: send only when every required consent is ticked (saves an OTP attempt and a round trip). */
const requireConsents = (given: ConsentGiven[], required: typeof OTP_VERIFY_CONSENTS) => {
  if (missingConsents(given, required).length) throw clientError('CONSENT_REQUIRED', 'Tick every consent first.');
};

function* verifyOtp(action: ApiRequestAction<OtpVerifyBody, CustomerFile>) {
  yield* runApi(onboardingActions, 'verifyOtp', action.meta, function* () {
    const id: number = yield* customerId();
    requireConsents(action.payload.consents, OTP_VERIFY_CONSENTS);
    const res: unknown = yield call(onboardingApi.verifyOtp, id, action.payload);
    return (yield* storeFile(res, id)) as CustomerFile;
  });
}

/** CONSENT_VERSION_STALE (8, 9): the doc says call API 6 again so the screen shows the new text. */
function* refreshStaleConsents({ payload }: PayloadAction<{ key: OnboardingApiKey; error: ApiError }>) {
  if (payload.error.code === 'CONSENT_VERSION_STALE') yield put(masterRequests.fetchConsentTexts());
  // 10: that verification is gone or already used; a new Aadhaar OTP (9) is needed.
  if (payload.error.code === 'VERIFICATION_NOT_FOUND' || payload.error.code === 'VERIFICATION_NOT_PENDING') {
    yield put(onboardingActions.aadhaarOtpSent(null));
  }
}

/** The customer moved on (another phone, the panel): what the screen shows is out of date. */
const STALE_FILE_CODES = [
  'APPLICATION_SUBMITTED', 'APPLICATION_STARTED', 'STATE_CHANGED', 'IDENTITY_LOCKED', 'FIELD_NOT_EDITABLE',
  'DOCUMENT_TYPE_UNKNOWN', 'DOCUMENT_REVIEWED', 'DOCUMENT_NOT_FOUND',
];

/** Reads the customer file again after such an error. Also used by the loan and center sagas. */
export function* refreshStaleFile({ payload }: PayloadAction<{ key: string; error: ApiError }>) {
  if (payload.key === 'getCustomer' || !STALE_FILE_CODES.includes(payload.error.code)) return;
  const id: number | null = yield select((s: RootState) => s.onboarding.customerId);
  if (id !== null) yield put(onboardingRequests.getCustomer(id));
}

function* createCustomer(action: ApiRequestAction<CreateCustomerBody, CreateCustomerResponse>) {
  yield* runApi(onboardingActions, 'createCustomer', action.meta, function* () {
    const res: CreateCustomerResponse = yield call(onboardingApi.createCustomer, action.payload);
    yield put(onboardingActions.fileLoaded(res));
    yield put(onboardingActions.resumedSet(!!res.resumed));
    return res;
  });
}

function* getCustomer(action: ApiRequestAction<number, CustomerFile>) {
  yield* runApi(onboardingActions, 'getCustomer', action.meta, function* () {
    const res: CustomerFile = yield call(onboardingApi.getCustomer, action.payload);
    yield put(onboardingActions.fileLoaded(res));
    return res;
  });
}

function* updateCustomer(action: ApiRequestAction<UpdateCustomerBody, CustomerFile>) {
  yield* runApi(onboardingActions, 'updateCustomer', action.meta, function* () {
    const id: number = yield* customerId();
    const res: unknown = yield call(onboardingApi.updateCustomer, id, action.payload);
    return (yield* storeFile(res, id)) as CustomerFile;
  });
}

function* sendOtp(action: ApiRequestAction<void, OtpSendResponse>) {
  yield* runApi(onboardingActions, 'sendOtp', action.meta, function* () {
    const id: number = yield* customerId();
    const language: string = yield select((s: RootState) => s.master.consentLanguage);
    const res: OtpSendResponse = yield call(onboardingApi.sendOtp, id, language);
    yield put(onboardingActions.otpSent(res));
    return res;
  });
}

function* sendAadhaarOtp(action: ApiRequestAction<AadhaarOtpBody, AadhaarOtpResponse>) {
  yield* runApi(onboardingActions, 'sendAadhaarOtp', action.meta, function* () {
    const id: number = yield* customerId();
    requireConsents(action.payload.consents, AADHAAR_OTP_CONSENTS);
    const res: AadhaarOtpResponse = yield call(onboardingApi.aadhaarOtp, id, action.payload);
    yield put(onboardingActions.aadhaarOtpSent(res));
    return res;
  });
}

function* verifyAadhaarOtp(action: ApiRequestAction<string, CustomerFile>) {
  yield* runApi(onboardingActions, 'verifyAadhaarOtp', action.meta, function* () {
    const id: number = yield* customerId();
    const sent: AadhaarOtpResponse | null = yield select((s: RootState) => s.onboarding.aadhaarOtp);
    if (!sent) throw clientError('NO_AADHAAR_OTP', 'Send the Aadhaar OTP first.');
    const res: CustomerFile = yield call(onboardingApi.aadhaarVerify, id, {
      verificationId: sent.verificationId,
      otp: action.payload,
    });
    yield put(onboardingActions.fileLoaded(res));
    return res;
  });
}

function* saveKycIds(action: ApiRequestAction<KycIdsBody, KycIdsResponse>) {
  yield* runApi(onboardingActions, 'saveKycIds', action.meta, function* () {
    const id: number = yield* customerId();
    const res: KycIdsResponse = yield call(onboardingApi.saveKycIds, id, action.payload);
    yield put(onboardingActions.fileLoaded(res));
    yield put(onboardingActions.panMessageSet(res.panMessage ?? null));
    return res;
  });
}

function* deleteDocument(action: ApiRequestAction<DocumentType, CustomerFile>) {
  yield* runApi(onboardingActions, 'deleteDocument', action.meta, function* () {
    const id: number = yield* customerId();
    const res: unknown = yield call(onboardingApi.deleteDocument, id, action.payload);
    return (yield* storeFile(res, id)) as CustomerFile;
  });
}

function* runCreditCheck(action: ApiRequestAction<void, CreditCheckResponse>) {
  yield* runApi(onboardingActions, 'runCreditCheck', action.meta, function* () {
    const id: number = yield* customerId();
    const res: CreditCheckResponse = yield call(onboardingApi.creditCheck, id);
    yield put(onboardingActions.fileLoaded(res));
    yield put(onboardingActions.reusedReportSet(!!res.reusedReport));
    return res;
  });
}

// The group's 1 km check (29) measures from where the live photo was taken.
const uploadLivePhoto = fileSave<LivePhotoBody>('uploadLivePhoto', async (id, body) => onboardingApi.livePhoto(id, { ...(await spotIfKnown()), ...body }));
const savePersonal = fileSave<PersonalBody>('savePersonal', onboardingApi.savePersonal);
const saveAddress = fileSave<AddressBody>('saveAddress', onboardingApi.saveAddress);
const uploadDocument = fileSave<DocumentUploadArgs>('uploadDocument', onboardingApi.uploadDocument);

export default function* onboardingSaga() {
  // Reads: latest wins. Saves: takeLeading ignores a double tap while the first save runs.
  yield takeLatest(onboardingRequests.getCustomer.type, getCustomer);
  yield takeLeading(onboardingRequests.createCustomer.type, createCustomer);
  yield takeLeading(onboardingRequests.updateCustomer.type, updateCustomer);
  yield takeLeading(onboardingRequests.sendOtp.type, sendOtp);
  yield takeLeading(onboardingRequests.verifyOtp.type, verifyOtp);
  yield takeLeading(onboardingRequests.sendAadhaarOtp.type, sendAadhaarOtp);
  yield takeLeading(onboardingRequests.verifyAadhaarOtp.type, verifyAadhaarOtp);
  yield takeLeading(onboardingRequests.uploadLivePhoto.type, uploadLivePhoto);
  yield takeLeading(onboardingRequests.savePersonal.type, savePersonal);
  yield takeLeading(onboardingRequests.saveAddress.type, saveAddress);
  yield takeLeading(onboardingRequests.saveKycIds.type, saveKycIds);
  // Each photo is its own upload: none may be dropped.
  yield takeEvery(onboardingRequests.uploadDocument.type, uploadDocument);
  yield takeEvery(onboardingRequests.deleteDocument.type, deleteDocument);
  yield takeLeading(onboardingRequests.runCreditCheck.type, runCreditCheck);
  yield takeEvery(onboardingActions.apiFail.type, refreshStaleConsents);
  yield takeEvery(onboardingActions.apiFail.type, refreshStaleFile);
}
