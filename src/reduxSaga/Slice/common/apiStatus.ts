/**
 * Shared by every module slice:
 * - apiAction(): a request action carrying the call's arguments (payload) and optional screen callbacks (meta).
 * - statusReducers(): loading / error per call, kept in `state.status[key]`.
 */
import { createAction, PayloadAction } from '@reduxjs/toolkit';
import { ApiCallbacks, ApiError, CallState, StatusMap } from '../../TypeRequest/common/apiTypes';

export const apiAction = <P = void, R = unknown>(type: string) =>
  createAction(type, (payload: P, callbacks?: ApiCallbacks<R>) => ({ payload, meta: callbacks }));

const IDLE: CallState = { loading: false, error: null };

export const statusReducers = <K extends string>() => ({
  apiStart(state: { status: StatusMap<K> }, { payload }: PayloadAction<K>) {
    state.status[payload] = { loading: true, error: null };
  },
  apiSuccess(state: { status: StatusMap<K> }, { payload }: PayloadAction<K>) {
    state.status[payload] = IDLE;
  },
  apiFail(state: { status: StatusMap<K> }, { payload }: PayloadAction<{ key: K; error: ApiError }>) {
    state.status[payload.key] = { loading: false, error: payload.error };
  },
  clearApiError(state: { status: StatusMap<K> }, { payload }: PayloadAction<K>) {
    state.status[payload] = IDLE;
  },
});

/** Selector-side helper: the call's state, idle when it never ran. */
export const callState = <K extends string>(status: StatusMap<K>, key: K): CallState => status[key] ?? IDLE;
