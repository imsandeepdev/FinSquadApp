/** Payout · the co-applicant’s consent, Aadhaar and credit report (41 to 46). */
import { call, put, select } from 'redux-saga/effects';
import { payoutApi } from '../../Request/payout';
import { payoutActions } from '../../Slice/payout/payoutSlice';
import type { RootState } from '../../Store';
import { ApiRequestAction } from '../../TypeRequest/common/apiTypes';
import { AadhaarOtpResponse } from '../../TypeRequest/onboarding';
import { CoApplicant, CoApplicantAadhaarBody, CoApplicantConsentBody, CoApplicantView, Language, OtpSent } from '../../TypeRequest/payout';
import { clientError, runApi } from '../common/apiSaga';
import { customerId, putFor } from './common';

export function* fetchCoApplicant(action: ApiRequestAction<number, CoApplicantView>) {
  yield* runApi(payoutActions, 'fetchCoApplicant', action.meta, function* () {
    yield put(payoutActions.customerOpened(action.payload));
    const view: CoApplicantView = yield call(payoutApi.getCoApplicant, action.payload);
    yield put(payoutActions.coApplicantLoaded({ customerId: action.payload, view }));
    return view;
  });
}

export function* sendCoApplicantOtp(action: ApiRequestAction<Language, OtpSent>) {
  yield* runApi(payoutActions, 'sendCoApplicantOtp', action.meta, function* () {
    const id: number = yield* customerId();
    const res: OtpSent = yield call(payoutApi.sendCoApplicantOtp, id, action.payload);
    return res;
  });
}

export function* verifyCoApplicantOtp(action: ApiRequestAction<CoApplicantConsentBody, CoApplicant>) {
  yield* runApi(payoutActions, 'verifyCoApplicantOtp', action.meta, function* () {
    const id: number = yield* customerId();
    const res: { coApplicant: CoApplicant } = yield call(payoutApi.verifyCoApplicantOtp, id, action.payload);
    yield* putFor(id, payoutActions.coApplicantSaved(res.coApplicant));
    return res.coApplicant;
  });
}

export function* sendCoApplicantAadhaar(action: ApiRequestAction<CoApplicantAadhaarBody, AadhaarOtpResponse>) {
  yield* runApi(payoutActions, 'sendCoApplicantAadhaar', action.meta, function* () {
    const id: number = yield* customerId();
    const res: AadhaarOtpResponse = yield call(payoutApi.sendCoApplicantAadhaar, id, action.payload);
    yield* putFor(id, payoutActions.aadhaarOtpSent(res));
    return res;
  });
}

export function* verifyCoApplicantAadhaar(action: ApiRequestAction<string, CoApplicant>) {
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

export function* coApplicantCreditCheck(action: ApiRequestAction<void, CoApplicant>) {
  yield* runApi(payoutActions, 'coApplicantCreditCheck', action.meta, function* () {
    const id: number = yield* customerId();
    const res: { coApplicant: CoApplicant } = yield call(payoutApi.coApplicantCreditCheck, id);
    yield* putFor(id, payoutActions.coApplicantSaved(res.coApplicant));
    return res.coApplicant;
  });
}
