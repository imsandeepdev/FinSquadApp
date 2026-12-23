/** Loan · loan application (19, 20). */
import { call, put } from 'redux-saga/effects';
import { loanApi } from '../../Request/loan';
import { loanActions } from '../../Slice/loan/loanSlice';
import { onboardingActions } from '../../Slice/onboarding/onboardingSlice';
import { ApiRequestAction } from '../../TypeRequest/common/apiTypes';
import { ApplicationBody, ApplicationSaveResponse, ApplicationView } from '../../TypeRequest/loan';
import { runApi } from '../common/apiSaga';
import { customerId } from '../onboarding';

export function* fetchApplication(action: ApiRequestAction<void, ApplicationView>) {
  yield* runApi(loanActions, 'fetchApplication', action.meta, function* () {
    const id: number = yield* customerId();
    const res: ApplicationView = yield call(loanApi.getApplication, id);
    yield put(loanActions.applicationLoaded(res));
    return res;
  });
}

export function* saveApplication(action: ApiRequestAction<ApplicationBody, ApplicationSaveResponse>) {
  yield* runApi(loanActions, 'saveApplication', action.meta, function* () {
    const id: number = yield* customerId();
    const res: ApplicationSaveResponse = yield call(loanApi.saveApplication, id, action.payload);
    yield put(onboardingActions.fileLoaded(res));
    yield put(loanActions.applicationSaved({ customerId: id, quote: res.quote ?? null, flags: res.flags ?? [] }));
    return res;
  });
}
