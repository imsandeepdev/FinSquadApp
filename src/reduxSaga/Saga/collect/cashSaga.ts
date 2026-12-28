/** Collection · cash in hand and deposits (64, 65). */
import { call, put, select } from 'redux-saga/effects';
import { newClientRef, pendingDepositKey } from '../../Helper/collect/collectHelper';
import { collectApi } from '../../Request/collect';
import { collectActions } from '../../Slice/collect/collectSlice';
import type { RootState } from '../../Store';
import { ApiRequestAction, UploadFile } from '../../TypeRequest/common/apiTypes';
import { Cash, DepositBody, DepositForm, DepositResponse, OwnReceipts, ReceiptsQuery } from '../../TypeRequest/collect';
import { clientError, runApi } from '../common/apiSaga';
import { forget, readPending, saveOnce, userId } from './common';

export const currentCash = (s: RootState) => s.collect.cash;

export function* readCash() {
  const pending: DepositBody | null = yield* readPending<DepositBody>(pendingDepositKey(yield* userId()));
  yield put(collectActions.depositPending(pending));
  const before: Cash | null = yield select(currentCash);
  const res: Cash = yield call(collectApi.getCash);
  const now: Cash | null = yield select(currentCash);
  if (now !== before && now) return now;
  yield put(collectActions.cashLoaded(res));
  return res;
}

export function* fetchReceipts(action: ApiRequestAction<ReceiptsQuery, OwnReceipts>) {
  yield* runApi(collectActions, 'fetchReceipts', action.meta, function* () {
    const res: OwnReceipts = yield call(collectApi.getReceipts, action.payload ?? {});
    yield put(collectActions.receiptsLoaded(res));
    return res;
  });
}

export function* fetchCash(action: ApiRequestAction<void, Cash>) {
  yield* runApi(collectActions, 'fetchCash', action.meta, function* () {
    return (yield* readCash()) as Cash;
  });
}

export function* sendDeposit(body: DepositBody, file?: UploadFile) {
  const key: string = pendingDepositKey(yield* userId());
  const res: DepositResponse = yield* saveOnce(key, body, collectActions.depositPending, () => collectApi.deposit(body, file));
  yield put(collectActions.cashLoaded(res.cash));
  return res;
}

export function* deposit(action: ApiRequestAction<DepositForm, DepositResponse>) {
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

export function* checkDeposit(action: ApiRequestAction<void, DepositResponse>) {
  yield* runApi(collectActions, 'checkDeposit', action.meta, function* () {
    const body: DepositBody | null = yield* readPending<DepositBody>(pendingDepositKey(yield* userId()));
    if (!body) throw clientError('PENDING_STORAGE', 'There is no open deposit. Look at the deposits below.');
    return (yield* sendDeposit(body)) as DepositResponse;
  });
}

export function* dropDeposit(action: ApiRequestAction<void, Cash>) {
  yield* runApi(collectActions, 'dropDeposit', action.meta, function* () {
    yield call(collectApi.getCash);
    yield* forget(pendingDepositKey(yield* userId()));
    return (yield* readCash()) as Cash;
  });
}
