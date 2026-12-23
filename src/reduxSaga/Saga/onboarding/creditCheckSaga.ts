/** Onboarding · credit check (16). */
import { call, put } from 'redux-saga/effects';
import { onboardingApi } from '../../Request/onboarding';
import { onboardingActions } from '../../Slice/onboarding/onboardingSlice';
import { ApiRequestAction } from '../../TypeRequest/common/apiTypes';
import { CreditCheckResponse } from '../../TypeRequest/onboarding';
import { runApi } from '../common/apiSaga';
import { customerId } from './common';

export function* runCreditCheck(action: ApiRequestAction<void, CreditCheckResponse>) {
  yield* runApi(onboardingActions, 'runCreditCheck', action.meta, function* () {
    const id: number = yield* customerId();
    const res: CreditCheckResponse = yield call(onboardingApi.creditCheck, id);
    yield put(onboardingActions.fileLoaded(res));
    yield put(onboardingActions.reusedReportSet(!!res.reusedReport));
    return res;
  });
}
