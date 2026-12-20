import { PayloadAction } from '@reduxjs/toolkit';
import { call, put, select, takeEvery, takeLatest, takeLeading } from 'redux-saga/effects';
import { keepPending, loadPending } from '../Config';
import { toApiError } from '../Helper/apiHelper';
import { NOTHING_SAVED, newClientRef, pendingDepositKey, pendingPaymentKey } from '../Helper/collectHelper';
import { collectApi } from '../Request/collectApi';
import { collectActions, CollectApiKey, collectRequests } from '../Slice/collectSlice';
import type { RootState } from '../Store';
import { ApiError, ApiRequestAction, UploadFile } from '../TypeRequest';
import {
  Cash, Collections, CollectionsQuery, DepositBody, DepositForm, DepositResponse, LoanAccount, PaymentBody, PaymentForm, PaymentResponse,
} from '../TypeRequest/collectTypes';
import { clientError, runApi } from './apiSaga';

function* userId() {
  const id: number | undefined = yield select((s: RootState) => s.auth.user?.id);
  if (id === undefined) throw clientError('TOKEN_MISSING', 'Please log in again.');
  return id;
}

/** The save without an answer, from the phone. Not readable = unknown: stop, or the money could be taken twice. */
function* readPending<T>(key: string) {
  try {
    return (yield call(loadPending, key)) as T | null;
  } catch {
    throw clientError('PENDING_STORAGE', 'Could not read the last save kept on this phone. Try again.');
  }
}

function* forget(key: string) {
  try {
    yield call(keepPending, key, null);
  } catch {
    // It stays: "check the last one" then answers repeated, nothing is saved twice.
  }
}

/**
 * Sends money so that it is never saved twice: the body is kept on the phone BEFORE it is sent, and removed only on a definite answer
 * (saved, or 400 / 404 / 409 = nothing was saved). No answer, 401, 403, 429 or 5xx: it may have been saved, so it stays and the same
 * body with the same clientRef is sent again.
 */
function* saveOnce<B extends { clientRef: string }, R>(
  key: string,
  body: B,
  pending: (body: B | null) => PayloadAction<any>,
  send: () => Promise<R>,
): Generator<unknown, R, any> {
  try {
    yield call(keepPending, key, body);
  } catch {
    throw clientError('PENDING_STORAGE', 'This phone could not keep the entry, so nothing was sent. Try again.');
  }
  yield put(pending(body));
  let res: R;
  try {
    res = yield call(send);
  } catch (e) {
    const error = toApiError(e);
    if (NOTHING_SAVED.includes(error.status)) {
      yield* forget(key);
      yield put(pending(null));
    }
    throw error;
  }
  yield* forget(key);
  yield put(pending(null));
  return res;
}

function* fetchCollections(action: ApiRequestAction<CollectionsQuery, Collections>) {
  yield* runApi(collectActions, 'fetchCollections', action.meta, function* () {
    const res: Collections = yield call(collectApi.getCollections, action.payload);
    yield put(collectActions.collectionsLoaded(res));
    return res;
  });
}

const currentLoan = (s: RootState) => s.collect.loan;
const currentCash = (s: RootState) => s.collect.cash;

function* readLoan(loanId: number) {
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

function* fetchLoan(action: ApiRequestAction<number, LoanAccount>) {
  yield* runApi(collectActions, 'fetchLoan', action.meta, function* () {
    yield put(collectActions.loanOpened(action.payload));
    return (yield* readLoan(action.payload)) as LoanAccount;
  });
}

function* sendPayment(loanId: number, body: PaymentBody) {
  const key: string = pendingPaymentKey(yield* userId(), loanId);
  const res: PaymentResponse = yield* saveOnce(key, body, kept => collectActions.paymentPending({ loanId, body: kept }), () => collectApi.pay(loanId, body));
  yield put(collectActions.loanLoaded(res.loan));
  return res;
}

function* pay(action: ApiRequestAction<{ loanId: number; form: PaymentForm }, PaymentResponse>) {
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

function* checkPayment(action: ApiRequestAction<number, PaymentResponse>) {
  yield* runApi(collectActions, 'checkPayment', action.meta, function* () {
    const body: PaymentBody | null = yield* readPending<PaymentBody>(pendingPaymentKey(yield* userId(), action.payload));
    if (!body) throw clientError('PENDING_STORAGE', 'There is no open payment. Look at the payments of this loan.');
    return (yield* sendPayment(action.payload, body)) as PaymentResponse;
  });
}

function* dropPayment(action: ApiRequestAction<number, LoanAccount>) {
  yield* runApi(collectActions, 'dropPayment', action.meta, function* () {
    // Read first: without the fresh receipts the officer could not check anything.
    yield call(collectApi.getLoan, action.payload);
    yield* forget(pendingPaymentKey(yield* userId(), action.payload));
    return (yield* readLoan(action.payload)) as LoanAccount;
  });
}

function* readCash() {
  const pending: DepositBody | null = yield* readPending<DepositBody>(pendingDepositKey(yield* userId()));
  yield put(collectActions.depositPending(pending));
  const before: Cash | null = yield select(currentCash);
  const res: Cash = yield call(collectApi.getCash);
  const now: Cash | null = yield select(currentCash);
  if (now !== before && now) return now;
  yield put(collectActions.cashLoaded(res));
  return res;
}

function* fetchCash(action: ApiRequestAction<void, Cash>) {
  yield* runApi(collectActions, 'fetchCash', action.meta, function* () {
    return (yield* readCash()) as Cash;
  });
}

function* sendDeposit(body: DepositBody, file?: UploadFile) {
  const key: string = pendingDepositKey(yield* userId());
  const res: DepositResponse = yield* saveOnce(key, body, collectActions.depositPending, () => collectApi.deposit(body, file));
  yield put(collectActions.cashLoaded(res.cash));
  return res;
}

function* deposit(action: ApiRequestAction<DepositForm, DepositResponse>) {
  yield* runApi(collectActions, 'deposit', action.meta, function* () {
    const { file, ...form } = action.payload;
    const open: DepositBody | null = yield* readPending<DepositBody>(pendingDepositKey(yield* userId()));
    if (open) {
      yield put(collectActions.depositPending(open));
      throw clientError('PENDING_STORAGE', 'Check the last deposit first: its answer has not come yet.');
    }
    return (yield* sendDeposit({ ...form, clientRef: newClientRef() }, file)) as DepositResponse;
  });
}

function* checkDeposit(action: ApiRequestAction<void, DepositResponse>) {
  yield* runApi(collectActions, 'checkDeposit', action.meta, function* () {
    const body: DepositBody | null = yield* readPending<DepositBody>(pendingDepositKey(yield* userId()));
    if (!body) throw clientError('PENDING_STORAGE', 'There is no open deposit. Look at the deposits below.');
    return (yield* sendDeposit(body)) as DepositResponse;
  });
}

function* dropDeposit(action: ApiRequestAction<void, Cash>) {
  yield* runApi(collectActions, 'dropDeposit', action.meta, function* () {
    yield call(collectApi.getCash);
    yield* forget(pendingDepositKey(yield* userId()));
    return (yield* readCash()) as Cash;
  });
}

/** A refusal because the figures moved on (paid elsewhere, receipt reversed, cash changed): read them again. */
function* refreshStale({ payload }: PayloadAction<{ key: CollectApiKey; error: ApiError }>) {
  const { key, error } = payload;
  if (error.status !== 409 && error.status !== 404) return;
  if (key === 'pay' || key === 'checkPayment') {
    const loan: LoanAccount | null = yield select(currentLoan);
    if (loan) yield put(collectRequests.fetchLoan(loan.loanId));
  }
  if (key === 'deposit' || key === 'checkDeposit') yield put(collectRequests.fetchCash());
}

export default function* collectSaga() {
  yield takeLatest(collectRequests.fetchCollections.type, fetchCollections);
  yield takeLatest(collectRequests.fetchLoan.type, fetchLoan);
  yield takeLatest(collectRequests.fetchCash.type, fetchCash);
  // Saves: a double tap while one runs is ignored.
  yield takeLeading(collectRequests.pay.type, pay);
  yield takeLeading(collectRequests.checkPayment.type, checkPayment);
  yield takeLeading(collectRequests.dropPayment.type, dropPayment);
  yield takeLeading(collectRequests.deposit.type, deposit);
  yield takeLeading(collectRequests.checkDeposit.type, checkDeposit);
  yield takeLeading(collectRequests.dropDeposit.type, dropDeposit);
  yield takeEvery(collectActions.apiFail.type, refreshStale);
}
