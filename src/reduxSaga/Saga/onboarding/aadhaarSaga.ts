/** Onboarding · Aadhaar KYC (9, 10). */
import { call, put, select } from 'redux-saga/effects';
import { AADHAAR_OTP_CONSENTS } from '../../Helper/master/masterHelper';
import { onboardingApi } from '../../Request/onboarding';
import { onboardingActions } from '../../Slice/onboarding/onboardingSlice';
import type { RootState } from '../../Store';
import { ApiRequestAction } from '../../TypeRequest/common/apiTypes';
import { AadhaarCard, AadhaarOtpBody, AadhaarOtpResponse, AadhaarVerifyBody, CustomerFile } from '../../TypeRequest/onboarding';
import { clientError, runApi } from '../common/apiSaga';
import { customerId, requireConsents } from './common';

/** 89. */
export function* newAadhaarOtp(action: ApiRequestAction<AadhaarOtpBody, AadhaarOtpResponse>) {
  yield* runApi(onboardingActions, 'newAadhaarOtp', action.meta, function* () {
    requireConsents(action.payload.consents, AADHAAR_OTP_CONSENTS);
    return (yield call(onboardingApi.newAadhaarOtp, action.payload)) as AadhaarOtpResponse;
  });
}

/** 90. */
export function* newAadhaarVerify(action: ApiRequestAction<AadhaarVerifyBody, AadhaarCard>) {
  yield* runApi(onboardingActions, 'newAadhaarVerify', action.meta, function* () {
    return (yield call(onboardingApi.newAadhaarVerify, action.payload)) as AadhaarCard;
  });
}

export function* sendAadhaarOtp(action: ApiRequestAction<AadhaarOtpBody, AadhaarOtpResponse>) {
  yield* runApi(onboardingActions, 'sendAadhaarOtp', action.meta, function* () {
    const id: number = yield* customerId();
    requireConsents(action.payload.consents, AADHAAR_OTP_CONSENTS);
    const res: AadhaarOtpResponse = yield call(onboardingApi.aadhaarOtp, id, action.payload);
    yield put(onboardingActions.aadhaarOtpSent(res));
    return res;
  });
}

export function* verifyAadhaarOtp(action: ApiRequestAction<string, CustomerFile>) {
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
