/**
 * Shared runner for every API saga:
 * status start -> body (API call + store updates) -> status success -> screen onSuccess.
 * On failure: status error, screen onError, and on a 401 the session is ended (Login opens).
 */
import { Action } from '@reduxjs/toolkit';
import { put } from 'redux-saga/effects';
import { isSessionError, logoutReason, toApiError } from '../../Helper/common/apiHelper';
import { sessionExpired } from '../../Slice/auth/authSlice';
import { ApiCallbacks, ApiError, KnownErrorCode } from '../../TypeRequest/common/apiTypes';

interface StatusActions<K extends string> {
  apiStart: (key: K) => Action;
  apiSuccess: (key: K) => Action;
  apiFail: (payload: { key: K; error: ApiError }) => Action;
}

// A screen callback that throws must not kill the saga watcher.
function runCallback<T>(cb: ((arg: T) => void) | undefined, arg: T) {
  if (!cb) return;
  try {
    cb(arg);
  } catch (e) {
    console.error('API callback failed', e);
  }
}

export function* runApi<K extends string, R>(
  actions: StatusActions<K>,
  key: K,
  callbacks: ApiCallbacks<R> | undefined,
  body: () => Generator<unknown, R, any>,
  /** false for calls made before a login (registration): their 401 is the registerToken's, not a session's. */
  session = true,
): Generator<unknown, R | undefined, any> {
  yield put(actions.apiStart(key));
  let result: R;
  try {
    result = yield* body();
  } catch (e) {
    const error = toApiError(e);
    yield put(actions.apiFail({ key, error }));
    if (session && isSessionError(error)) yield put(sessionExpired(logoutReason(error)));
    runCallback(callbacks?.onError, error);
    return undefined;
  }
  yield put(actions.apiSuccess(key));
  runCallback(callbacks?.onSuccess, result);
  return result;
}

/** Thrown by a saga when a call cannot start (e.g. no customer open). */
export const clientError = (code: KnownErrorCode, message: string): ApiError => ({ status: 0, code, message });
