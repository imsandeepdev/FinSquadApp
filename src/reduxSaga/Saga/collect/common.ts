/** Collection sagas · shared: money is never saved twice (the body is kept on the phone until a definite answer). */
import { PayloadAction } from '@reduxjs/toolkit';
import { call, put, select } from 'redux-saga/effects';
import { keepPending, loadPending } from '../../Config';
import { toApiError } from '../../Helper/common/apiHelper';
import { nothingSaved } from '../../Helper/collect/collectHelper';
import type { RootState } from '../../Store';
import { clientError } from '../common/apiSaga';

export function* userId() {
  const id: number | undefined = yield select((s: RootState) => s.auth.user?.id);
  if (id === undefined) throw clientError('TOKEN_MISSING', 'Please log in again.');
  return id;
}

/** The save without an answer, from the phone. Not readable = unknown: stop, or the money could be taken twice. */
export function* readPending<T>(key: string) {
  try {
    return (yield call(loadPending, key)) as T | null;
  } catch {
    throw clientError('PENDING_STORAGE', 'Could not read the last save kept on this phone. Try again.');
  }
}

export function* forget(key: string) {
  try {
    yield call(keepPending, key, null);
  } catch {
    // It stays: "check the last one" then answers repeated, nothing is saved twice.
  }
}

/**
 * Sends money so that it is never saved twice: the body is kept on the phone BEFORE it is sent, and removed only on a definite answer
 * (saved, or 400 / 404 / 409 / MANDATE_CANCEL_FAILED = nothing was saved). No answer, 401, 403, 429 or 5xx: it may have been saved, so it stays and the same
 * body with the same clientRef is sent again.
 */
export function* saveOnce<B extends { clientRef: string }, R>(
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
    if (nothingSaved(error)) {
      yield* forget(key);
      yield put(pending(null));
    }
    throw error;
  }
  yield* forget(key);
  yield put(pending(null));
  return res;
}
