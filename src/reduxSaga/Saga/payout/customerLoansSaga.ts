/** Payout · the customer’s loans (40). */
import { call, put } from 'redux-saga/effects';
import { payoutApi } from '../../Request/payout';
import { payoutActions } from '../../Slice/payout/payoutSlice';
import { ApiRequestAction } from '../../TypeRequest/common/apiTypes';
import { CustomerLoans } from '../../TypeRequest/payout';
import { runApi } from '../common/apiSaga';

export function* fetchLoans(action: ApiRequestAction<number, CustomerLoans>) {
  yield* runApi(payoutActions, 'fetchLoans', action.meta, function* () {
    const res: CustomerLoans = yield call(payoutApi.getLoans, action.payload);
    yield put(payoutActions.loansLoaded(res));
    return res;
  });
}
