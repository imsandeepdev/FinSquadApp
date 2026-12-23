/** Payout · the checklist and its saves (47 to 55). */
import { call, put } from 'redux-saga/effects';
import { payoutApi } from '../../Request/payout';
import { payoutActions, PayoutApiKey } from '../../Slice/payout/payoutSlice';
import { ApiRequestAction } from '../../TypeRequest/common/apiTypes';
import { PayoutPapers } from '../../TypeRequest/payout';
import { runApi } from '../common/apiSaga';
import { customerId } from './common';

export function* fetchPapers(action: ApiRequestAction<number, PayoutPapers>) {
  yield* runApi(payoutActions, 'fetchPapers', action.meta, function* () {
    yield put(payoutActions.customerOpened(action.payload));
    const res: PayoutPapers = yield call(payoutApi.getPapers, action.payload);
    yield put(payoutActions.papersLoaded(res));
    return res;
  });
}

/** 48 to 55: every save answers the whole checklist again. */
export const papersSave = <P, R extends PayoutPapers = PayoutPapers>(key: PayoutApiKey, api: (id: number, payload: P) => Promise<R>) =>
  function* (action: ApiRequestAction<P, R>) {
    yield* runApi(payoutActions, key, action.meta, function* () {
      const id: number = yield* customerId();
      const res: R = yield call(api, id, action.payload);
      yield put(payoutActions.papersLoaded(res));
      return res;
    });
  };
