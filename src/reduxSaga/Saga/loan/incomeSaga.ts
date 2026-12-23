/** Loan · household income (17, 18). */
import { call, put } from 'redux-saga/effects';
import { loanApi } from '../../Request/loan';
import { loanActions } from '../../Slice/loan/loanSlice';
import { onboardingActions } from '../../Slice/onboarding/onboardingSlice';
import { ApiRequestAction } from '../../TypeRequest/common/apiTypes';
import { IncomeBody, IncomeSaveResponse, IncomeView } from '../../TypeRequest/loan';
import { clientError, runApi } from '../common/apiSaga';
import { customerId } from '../onboarding';

export function* fetchIncome(action: ApiRequestAction<void, IncomeView>) {
  yield* runApi(loanActions, 'fetchIncome', action.meta, function* () {
    const id: number = yield* customerId();
    const res: IncomeView = yield call(loanApi.getIncome, id);
    yield put(loanActions.incomeLoaded(res));
    return res;
  });
}

export function* saveIncome(action: ApiRequestAction<IncomeBody, IncomeSaveResponse>) {
  yield* runApi(loanActions, 'saveIncome', action.meta, function* () {
    const id: number = yield* customerId();
    const { activities, householdExpenses } = action.payload;
    // The doc's limits, checked before the round trip.
    if (!activities.length || activities.length > 3) throw clientError('VALIDATION', 'Add 1 to 3 business activities.');
    if (!(householdExpenses.FOOD > 0)) throw clientError('VALIDATION', 'Enter the monthly food and groceries cost.');
    const res: IncomeSaveResponse = yield call(loanApi.saveIncome, id, action.payload);
    yield put(onboardingActions.fileLoaded(res));
    yield put(loanActions.incomeSaved(res));
    return res;
  });
}
