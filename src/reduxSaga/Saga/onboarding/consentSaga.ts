/** Onboarding · mobile OTP and consents (7, 8). */
import { call, put, select } from 'redux-saga/effects';
import { OTP_VERIFY_CONSENTS } from '../../Helper/master/masterHelper';
import { onboardingApi } from '../../Request/onboarding';
import { onboardingActions } from '../../Slice/onboarding/onboardingSlice';
import type { RootState } from '../../Store';
import { ApiRequestAction } from '../../TypeRequest/common/apiTypes';
import { CustomerFile, OtpSendResponse, OtpVerifyBody } from '../../TypeRequest/onboarding';
import { runApi } from '../common/apiSaga';
import { customerId, requireConsents, storeFile } from './common';

export function* verifyOtp(action: ApiRequestAction<OtpVerifyBody, CustomerFile>) {
  yield* runApi(onboardingActions, 'verifyOtp', action.meta, function* () {
    const id: number = yield* customerId();
    requireConsents(action.payload.consents, OTP_VERIFY_CONSENTS);
    const res: unknown = yield call(onboardingApi.verifyOtp, id, action.payload);
    return (yield* storeFile(res, id)) as CustomerFile;
  });
}

export function* sendOtp(action: ApiRequestAction<void, OtpSendResponse>) {
  yield* runApi(onboardingActions, 'sendOtp', action.meta, function* () {
    const id: number = yield* customerId();
    const language: string = yield select((s: RootState) => s.master.consentLanguage);
    const res: OtpSendResponse = yield call(onboardingApi.sendOtp, id, language);
    yield put(onboardingActions.otpSent(res));
    return res;
  });
}
