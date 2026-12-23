import { PayloadAction } from '@reduxjs/toolkit';
import { put, select, takeEvery, takeLatest, takeLeading } from 'redux-saga/effects';
import { collectActions, CollectApiKey, collectRequests } from '../../Slice/collect/collectSlice';
import { ApiError } from '../../TypeRequest/common/apiTypes';
import { LoanAccount } from '../../TypeRequest/collect';
import { checkPayment, currentLoan, dropPayment, fetchCollections, fetchLoan, pay } from './paymentSaga';
import { checkDeposit, deposit, dropDeposit, fetchCash } from './cashSaga';
export * from './common';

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
