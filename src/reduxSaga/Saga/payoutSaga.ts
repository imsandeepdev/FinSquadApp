import { Action, PayloadAction } from '@reduxjs/toolkit';
import { call, put, select, takeEvery, takeLatest, takeLeading } from 'redux-saga/effects';
import { spotIfKnown } from '../../utils/location';
import { isSessionError } from '../Helper/apiHelper';
import { payoutApi } from '../Request/payoutApi';
import { payoutActions, PayoutApiKey, payoutRequests } from '../Slice/payoutSlice';
import type { RootState } from '../Store';
import { ApiError, ApiRequestAction } from '../TypeRequest';
import { AadhaarOtpResponse } from '../TypeRequest/onboardingTypes';
import {
  BankAccountBody,
  CenterDeclaration,
  CoApplicant,
  CoApplicantAadhaarBody,
  CoApplicantConsentBody,
  CoApplicantView,
  ConditionEvidenceArgs,
  CustomerLoans,
  DeclarationBody,
  Language,
  MandateBody,
  OtpSent,
  PayoutList,
  PayoutPapers,
  PayoutQuery,
  RepaymentModeCode,
} from '../TypeRequest/payoutTypes';
import { clientError, runApi } from './apiSaga';

/** The customer whose papers are open (41, 47). */
function* customerId() {
  const id: number | null = yield select((s: RootState) => s.payout.customerId);
  if (id === null) throw clientError('NO_CUSTOMER', 'Open the customer again and retry.');
  return id;
}

/** Stores an answer only while its customer is still the open one: it may come after the officer went on to the next. */
function* putFor(id: number, action: Action) {
  const open: number | null = yield select((s: RootState) => s.payout.customerId);
  if (open === id) yield put(action);
}

function* fetchLoans(action: ApiRequestAction<number, CustomerLoans>) {
  yield* runApi(payoutActions, 'fetchLoans', action.meta, function* () {
    const res: CustomerLoans = yield call(payoutApi.getLoans, action.payload);
    yield put(payoutActions.loansLoaded(res));
    return res;
  });
}

function* fetchPapers(action: ApiRequestAction<number, PayoutPapers>) {
  yield* runApi(payoutActions, 'fetchPapers', action.meta, function* () {
    yield put(payoutActions.customerOpened(action.payload));
    const res: PayoutPapers = yield call(payoutApi.getPapers, action.payload);
    yield put(payoutActions.papersLoaded(res));
    return res;
  });
}

/** 48 to 55: every save answers the whole checklist again. */
const papersSave = <P, R extends PayoutPapers = PayoutPapers>(key: PayoutApiKey, api: (id: number, payload: P) => Promise<R>) =>
  function* (action: ApiRequestAction<P, R>) {
    yield* runApi(payoutActions, key, action.meta, function* () {
      const id: number = yield* customerId();
      const res: R = yield call(api, id, action.payload);
      yield put(payoutActions.papersLoaded(res));
      return res;
    });
  };

function* fetchCoApplicant(action: ApiRequestAction<number, CoApplicantView>) {
  yield* runApi(payoutActions, 'fetchCoApplicant', action.meta, function* () {
    yield put(payoutActions.customerOpened(action.payload));
    const view: CoApplicantView = yield call(payoutApi.getCoApplicant, action.payload);
    yield put(payoutActions.coApplicantLoaded({ customerId: action.payload, view }));
    return view;
  });
}

function* sendCoApplicantOtp(action: ApiRequestAction<Language, OtpSent>) {
  yield* runApi(payoutActions, 'sendCoApplicantOtp', action.meta, function* () {
    const id: number = yield* customerId();
    const res: OtpSent = yield call(payoutApi.sendCoApplicantOtp, id, action.payload);
    return res;
  });
}

function* verifyCoApplicantOtp(action: ApiRequestAction<CoApplicantConsentBody, CoApplicant>) {
  yield* runApi(payoutActions, 'verifyCoApplicantOtp', action.meta, function* () {
    const id: number = yield* customerId();
    const res: { coApplicant: CoApplicant } = yield call(payoutApi.verifyCoApplicantOtp, id, action.payload);
    yield* putFor(id, payoutActions.coApplicantSaved(res.coApplicant));
    return res.coApplicant;
  });
}

function* sendCoApplicantAadhaar(action: ApiRequestAction<CoApplicantAadhaarBody, AadhaarOtpResponse>) {
  yield* runApi(payoutActions, 'sendCoApplicantAadhaar', action.meta, function* () {
    const id: number = yield* customerId();
    const res: AadhaarOtpResponse = yield call(payoutApi.sendCoApplicantAadhaar, id, action.payload);
    yield* putFor(id, payoutActions.aadhaarOtpSent(res));
    return res;
  });
}

function* verifyCoApplicantAadhaar(action: ApiRequestAction<string, CoApplicant>) {
  yield* runApi(payoutActions, 'verifyCoApplicantAadhaar', action.meta, function* () {
    const id: number = yield* customerId();
    const sent: AadhaarOtpResponse | null = yield select((s: RootState) => s.payout.aadhaarOtp);
    if (!sent) throw clientError('NO_AADHAAR_OTP', 'Send the Aadhaar OTP first.');
    const res: { coApplicant: CoApplicant } = yield call(payoutApi.verifyCoApplicantAadhaar, id, sent.verificationId, action.payload);
    yield* putFor(id, payoutActions.aadhaarOtpSent(null));
    yield* putFor(id, payoutActions.coApplicantSaved(res.coApplicant));
    return res.coApplicant;
  });
}

function* coApplicantCreditCheck(action: ApiRequestAction<void, CoApplicant>) {
  yield* runApi(payoutActions, 'coApplicantCreditCheck', action.meta, function* () {
    const id: number = yield* customerId();
    const res: { coApplicant: CoApplicant } = yield call(payoutApi.coApplicantCreditCheck, id);
    yield* putFor(id, payoutActions.coApplicantSaved(res.coApplicant));
    return res.coApplicant;
  });
}

function* fetchDeclaration(action: ApiRequestAction<number, CenterDeclaration>) {
  yield* runApi(payoutActions, 'fetchDeclaration', action.meta, function* () {
    const res: CenterDeclaration = yield call(payoutApi.getDeclaration, action.payload);
    yield put(payoutActions.declarationLoaded(res));
    return res;
  });
}

function* signDeclaration(action: ApiRequestAction<DeclarationBody & { centerId: number }, CenterDeclaration>) {
  yield* runApi(payoutActions, 'signDeclaration', action.meta, function* () {
    const { centerId, ...body } = action.payload;
    const spot: Awaited<ReturnType<typeof spotIfKnown>> = yield call(spotIfKnown);
    const res: CenterDeclaration = yield call(payoutApi.signDeclaration, centerId, { ...spot, ...body });
    yield put(payoutActions.declarationLoaded(res));
    return res;
  });
}

function* fetchPayouts(action: ApiRequestAction<PayoutQuery, PayoutList>) {
  yield* runApi(payoutActions, 'fetchPayouts', action.meta, function* () {
    const res: PayoutList = yield call(payoutApi.getPayouts, action.payload);
    yield put(payoutActions.payoutsLoaded(res));
    return res;
  });
}

const CO_APPLICANT_CALLS: PayoutApiKey[] = [
  'sendCoApplicantOtp', 'verifyCoApplicantOtp', 'sendCoApplicantAadhaar', 'verifyCoApplicantAadhaar', 'coApplicantCreditCheck',
];
const PAPER_CALLS: PayoutApiKey[] = [
  'addBankAccount', 'setRepaymentMode', 'sendAgreement', 'resendAgreement', 'startMandate', 'resendMandate', 'refreshPapers', 'sendConditionPhoto',
];
/** 41 must be read again: the step is done elsewhere, its text changed, or the Aadhaar is another person's. */
const CO_APPLICANT_STALE = [
  'ALREADY_VERIFIED', 'STEP_OUT_OF_ORDER', 'CONSENT_VERSION_STALE', 'AADHAAR_MISMATCH', 'NO_CO_APPLICANT', 'PAYOUT_STARTED', 'LOAN_RUNNING',
];

/** A refusal that says the screen is out of date: read it again. */
function* refreshStale({ payload }: PayloadAction<{ key: PayoutApiKey; error: ApiError }>) {
  const { key, error } = payload;
  if (error.status === 0 || isSessionError(error)) return;
  const id: number | null = yield select((s: RootState) => s.payout.customerId);
  if (CO_APPLICANT_CALLS.includes(key)) {
    if (['AADHAAR_MISMATCH', 'VERIFICATION_NOT_FOUND', 'VERIFICATION_NOT_PENDING'].includes(error.code)) yield put(payoutActions.aadhaarOtpSent(null));
    if (id !== null && CO_APPLICANT_STALE.includes(error.code)) yield put(payoutRequests.fetchCoApplicant(id));
  }
  // 409: another state than the screen shows (payout started, agreement signed, link expired). 404: the condition is gone.
  if (id !== null && PAPER_CALLS.includes(key) && (error.status === 409 || error.status === 404)) yield put(payoutRequests.fetchPapers(id));
  if (key === 'signDeclaration' && error.status === 409) {
    const centerId: number | undefined = yield select((s: RootState) => s.payout.declaration?.center.id);
    if (centerId !== undefined) yield put(payoutRequests.fetchDeclaration(centerId));
  }
}

export default function* payoutSaga() {
  yield takeLatest(payoutRequests.fetchLoans.type, fetchLoans);
  yield takeLatest(payoutRequests.fetchPapers.type, fetchPapers);
  yield takeLatest(payoutRequests.fetchCoApplicant.type, fetchCoApplicant);
  yield takeLatest(payoutRequests.fetchDeclaration.type, fetchDeclaration);
  yield takeLatest(payoutRequests.fetchPayouts.type, fetchPayouts);
  yield takeLeading(payoutRequests.sendCoApplicantOtp.type, sendCoApplicantOtp);
  yield takeLeading(payoutRequests.verifyCoApplicantOtp.type, verifyCoApplicantOtp);
  yield takeLeading(payoutRequests.sendCoApplicantAadhaar.type, sendCoApplicantAadhaar);
  yield takeLeading(payoutRequests.verifyCoApplicantAadhaar.type, verifyCoApplicantAadhaar);
  yield takeLeading(payoutRequests.coApplicantCreditCheck.type, coApplicantCreditCheck);
  yield takeLeading(payoutRequests.addBankAccount.type, papersSave<BankAccountBody>('addBankAccount', payoutApi.addBankAccount));
  yield takeLeading(payoutRequests.setRepaymentMode.type, papersSave<RepaymentModeCode>('setRepaymentMode', payoutApi.setRepaymentMode));
  yield takeLeading(payoutRequests.sendAgreement.type, papersSave<void>('sendAgreement', payoutApi.sendAgreement));
  yield takeLeading(payoutRequests.resendAgreement.type, papersSave<void>('resendAgreement', payoutApi.resendAgreement));
  yield takeLeading(payoutRequests.startMandate.type, papersSave<MandateBody>('startMandate', payoutApi.startMandate));
  yield takeLeading(payoutRequests.resendMandate.type, papersSave<void>('resendMandate', payoutApi.resendMandate));
  yield takeLeading(payoutRequests.refreshPapers.type, papersSave<void>('refreshPapers', payoutApi.refreshPapers));
  yield takeLeading(
    payoutRequests.sendConditionPhoto.type,
    papersSave<ConditionEvidenceArgs>('sendConditionPhoto', async (id, { conditionId, file }) =>
      payoutApi.sendConditionPhoto(id, conditionId, file, await spotIfKnown()),
    ),
  );
  yield takeLeading(payoutRequests.signDeclaration.type, signDeclaration);
  yield takeEvery(payoutActions.apiFail.type, refreshStale);
}
