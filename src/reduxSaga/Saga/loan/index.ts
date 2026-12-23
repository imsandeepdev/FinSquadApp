import { PayloadAction } from '@reduxjs/toolkit';
import { put, takeEvery, takeLatest, takeLeading } from 'redux-saga/effects';
import { isSessionError } from '../../Helper/common/apiHelper';
import { loanActions, LoanApiKey, loanRequests } from '../../Slice/loan/loanSlice';
import { ApiError } from '../../TypeRequest/common/apiTypes';
import { refreshStaleFile } from '../onboarding';
import { fetchIncome, saveIncome } from './incomeSaga';
import { fetchApplication, saveApplication } from './applicationSaga';
import { confirmLoan, declineLoan, fetchConfirmation, sendConfirmationOtp } from './confirmationSaga';

/**
 * Errors that mean the screen's data is out of date: read it again so the agent sees the current state.
 * Any refusal of 37 / 38 / 39 -> 36 (a new blocker, new terms or new consent texts); 20 refused -> 19 (the scheme's settings may have changed).
 */
function* refreshStale({ payload }: PayloadAction<{ key: LoanApiKey; error: ApiError }>) {
  const { key, error } = payload;
  if (error.status === 0 || isSessionError(error)) return;
  if (key === 'confirmLoan' || key === 'sendConfirmationOtp' || key === 'declineLoan') yield put(loanRequests.fetchConfirmation());
  if (key === 'saveApplication') yield put(loanRequests.fetchApplication());
}

export default function* loanSaga() {
  // Reads: latest wins. Saves: takeLeading ignores a double tap while the first save runs.
  yield takeLatest(loanRequests.fetchIncome.type, fetchIncome);
  yield takeLeading(loanRequests.saveIncome.type, saveIncome);
  yield takeLatest(loanRequests.fetchApplication.type, fetchApplication);
  yield takeLeading(loanRequests.saveApplication.type, saveApplication);
  yield takeLatest(loanRequests.fetchConfirmation.type, fetchConfirmation);
  yield takeLeading(loanRequests.sendConfirmationOtp.type, sendConfirmationOtp);
  yield takeLeading(loanRequests.confirmLoan.type, confirmLoan);
  yield takeLeading(loanRequests.declineLoan.type, declineLoan);
  yield takeEvery(loanActions.apiFail.type, refreshStale);
  yield takeEvery(loanActions.apiFail.type, refreshStaleFile);
}
