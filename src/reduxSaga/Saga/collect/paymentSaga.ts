/** Collection · loans to collect from, loan account, payment (59 to 61). */
import { call, put, select } from 'redux-saga/effects';
import { newClientRef, pendingPaymentKey } from '../../Helper/collect/collectHelper';
import { collectApi } from '../../Request/collect';
import { collectActions } from '../../Slice/collect/collectSlice';
import type { RootState } from '../../Store';
import { ApiRequestAction } from '../../TypeRequest/common/apiTypes';
import { Collections, CollectionsQuery, LoanAccount, PaymentBody, PaymentForm, PaymentResponse } from '../../TypeRequest/collect';
import { clientError, runApi } from '../common/apiSaga';
import { forget, readPending, saveOnce, userId } from './common';

export function* fetchCollections(action: ApiRequestAction<CollectionsQuery, Collections>) {
  yield* runApi(collectActions, 'fetchCollections', action.meta, function* () {
    const res: Collections = yield call(collectApi.getCollections, action.payload);
    yield put(collectActions.collectionsLoaded(res));
    return res;
  });
}

export const currentLoan = (s: RootState) => s.collect.loan;

export function* readLoan(loanId: number) {
  const key: string = pendingPaymentKey(yield* userId(), loanId);
  const pending: PaymentBody | null = yield* readPending<PaymentBody>(key);
  yield put(collectActions.paymentPending({ loanId, body: pending }));
  const before: LoanAccount | null = yield select(currentLoan);
  const res: LoanAccount = yield call(collectApi.getLoan, loanId);
  // A payment saved while this was loading brought newer figures.
  const now: LoanAccount | null = yield select(currentLoan);
  if (now !== before && now) return now;
  yield put(collectActions.loanLoaded(res));
  return res;
}

export function* fetchLoan(action: ApiRequestAction<number, LoanAccount>) {
  yield* runApi(collectActions, 'fetchLoan', action.meta, function* () {
    yield put(collectActions.loanOpened(action.payload));
    return (yield* readLoan(action.payload)) as LoanAccount;
  });
}

export function* sendPayment(loanId: number, body: PaymentBody) {
  const key: string = pendingPaymentKey(yield* userId(), loanId);
  const res: PaymentResponse = yield* saveOnce(key, body, kept => collectActions.paymentPending({ loanId, body: kept }), () => collectApi.pay(loanId, body));
  yield put(collectActions.loanLoaded(res.loan));
  return res;
}

export function* pay(action: ApiRequestAction<{ loanId: number; form: PaymentForm }, PaymentResponse>) {
  yield* runApi(collectActions, 'pay', action.meta, function* () {
    const { loanId, form } = action.payload;
    const open: PaymentBody | null = yield* readPending<PaymentBody>(pendingPaymentKey(yield* userId(), loanId));
    if (open) {
      yield put(collectActions.paymentPending({ loanId, body: open }));
      throw clientError('PENDING_STORAGE', 'Check the last payment first: its answer has not come yet.');
    }
    return (yield* sendPayment(loanId, { ...form, clientRef: newClientRef() })) as PaymentResponse;
  });
}

export function* checkPayment(action: ApiRequestAction<number, PaymentResponse>) {
  yield* runApi(collectActions, 'checkPayment', action.meta, function* () {
    const body: PaymentBody | null = yield* readPending<PaymentBody>(pendingPaymentKey(yield* userId(), action.payload));
    if (!body) throw clientError('PENDING_STORAGE', 'There is no open payment. Look at the payments of this loan.');
    return (yield* sendPayment(action.payload, body)) as PaymentResponse;
  });
}

export function* dropPayment(action: ApiRequestAction<number, LoanAccount>) {
  yield* runApi(collectActions, 'dropPayment', action.meta, function* () {
    // Read first: without the fresh receipts the officer could not check anything.
    yield call(collectApi.getLoan, action.payload);
    yield* forget(pendingPaymentKey(yield* userId(), action.payload));
    return (yield* readLoan(action.payload)) as LoanAccount;
  });
}
