/** Collection · pay-off (67, 68): kept on the phone like a payment (61), so it is never taken twice. */
import { call, put } from 'redux-saga/effects';
import { newClientRef, pendingPaymentKey } from '../../Helper/collect/collectHelper';
import { collectApi } from '../../Request/collect';
import { collectActions } from '../../Slice/collect/collectSlice';
import { ApiRequestAction } from '../../TypeRequest/common/apiTypes';
import { PaymentBody, PaymentResponse, PayoffForm, PayoffQuote } from '../../TypeRequest/collect';
import { clientError, runApi } from '../common/apiSaga';
import { readPending, userId } from './common';
import { sendPayment } from './paymentSaga';

export function* fetchPayoff(action: ApiRequestAction<number, PayoffQuote>) {
  yield* runApi(collectActions, 'fetchPayoff', action.meta, function* () {
    const res: PayoffQuote = yield call(collectApi.getPayoff, action.payload);
    yield put(collectActions.payoffLoaded(res));
    return res;
  });
}

export function* payoff(action: ApiRequestAction<{ loanId: number; form: PayoffForm }, PaymentResponse>) {
  yield* runApi(collectActions, 'payoff', action.meta, function* () {
    const { loanId, form } = action.payload;
    const open: PaymentBody | null = yield* readPending<PaymentBody>(pendingPaymentKey(yield* userId(), loanId));
    if (open) {
      yield put(collectActions.paymentPending({ loanId, body: open }));
      throw clientError('PENDING_STORAGE', 'Check the last payment first: its answer has not come yet.');
    }
    return (yield* sendPayment(loanId, { ...form, clientRef: newClientRef(), payoff: true })) as PaymentResponse;
  });
}
