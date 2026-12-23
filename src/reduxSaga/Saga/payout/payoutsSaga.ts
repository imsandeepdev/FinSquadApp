/** Payout · where each payout stands (58). */
import { call, put } from 'redux-saga/effects';
import { payoutApi } from '../../Request/payout';
import { payoutActions } from '../../Slice/payout/payoutSlice';
import { ApiRequestAction } from '../../TypeRequest/common/apiTypes';
import { PayoutList, PayoutQuery } from '../../TypeRequest/payout';
import { runApi } from '../common/apiSaga';

export function* fetchPayouts(action: ApiRequestAction<PayoutQuery, PayoutList>) {
  yield* runApi(payoutActions, 'fetchPayouts', action.meta, function* () {
    const res: PayoutList = yield call(payoutApi.getPayouts, action.payload);
    yield put(payoutActions.payoutsLoaded(res));
    return res;
  });
}
