/** Payout sagas · shared: the open customer, storing an answer only for the customer still open. */
import { Action } from '@reduxjs/toolkit';
import { put, select } from 'redux-saga/effects';
import type { RootState } from '../../Store';
import { clientError } from '../common/apiSaga';

/** The customer whose papers are open (41, 47). */
export function* customerId() {
  const id: number | null = yield select((s: RootState) => s.payout.customerId);
  if (id === null) throw clientError('NO_CUSTOMER', 'Open the customer again and retry.');
  return id;
}

/** Stores an answer only while its customer is still the open one: it may come after the officer went on to the next. */
export function* putFor(id: number, action: Action) {
  const open: number | null = yield select((s: RootState) => s.payout.customerId);
  if (open === id) yield put(action);
}
