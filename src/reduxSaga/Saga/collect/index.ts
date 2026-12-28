import { PayloadAction } from '@reduxjs/toolkit';
import type { RootState } from '../../Store';
import { put, select, takeEvery, takeLatest, takeLeading } from 'redux-saga/effects';
import { collectActions, CollectApiKey, collectRequests } from '../../Slice/collect/collectSlice';
import { ApiError } from '../../TypeRequest/common/apiTypes';
import { LoanAccount } from '../../TypeRequest/collect';
import { checkPayment, currentLoan, dropPayment, fetchCollections, fetchLoan, pay } from './paymentSaga';
import { checkDeposit, deposit, dropDeposit, fetchCash, fetchReceipts } from './cashSaga';
import { fetchPayoff, payoff } from './payoffSaga';
import { closeMeeting, currentMeeting, fetchMeeting, fetchMeetingHistory, fetchMeetings, markAttendance } from './meetingSaga';
import { checkFollowup, fetchRepeat, followup, startRepeat } from './followupSaga';
import { Meeting } from '../../TypeRequest/collect';
export * from './common';

const LOAN_KEYS: CollectApiKey[] = ['pay', 'checkPayment', 'payoff', 'fetchPayoff', 'followup', 'checkFollowup'];
const MEETING_KEYS: CollectApiKey[] = ['markAttendance', 'closeMeeting'];

/**
 * A refusal because the figures moved on (paid elsewhere, receipt reversed, an Autopay at the bank, the day changed, cash changed,
 * the meeting closed or a new receipt came): read them again.
 */
function* refreshStale({ payload }: PayloadAction<{ key: CollectApiKey; error: ApiError }>) {
  const { key, error } = payload;
  // 71 / 72 refused with 400 (NOT_A_MEMBER) or 403 (NOT_CENTER_OFFICER): the meeting is stale too.
  const meetingRefused = MEETING_KEYS.includes(key) && (error.status === 400 || error.status === 403);
  if (error.status !== 409 && error.status !== 404 && error.code !== 'PROMISE_REQUIRED' && !meetingRefused) return;
  if (LOAN_KEYS.includes(key)) {
    const loan: LoanAccount | null = yield select(currentLoan);
    if (loan) yield put(collectRequests.fetchLoan(loan.loanId));
    if (loan && error.code === 'PAYOFF_AMOUNT_CHANGED') yield put(collectRequests.fetchPayoff(loan.loanId));
  }
  if (key === 'deposit' || key === 'checkDeposit') yield put(collectRequests.fetchCash());
  // 76 refused (REPEAT_NOT_ELIGIBLE, APPLICATION_IN_FLIGHT, STATE_CHANGED): read the offer again.
  if (key === 'startRepeat' && error.status === 409) {
    const loanId: number | undefined = yield select((s: RootState) => s.collect.repeat?.loanId);
    if (loanId) yield put(collectRequests.fetchRepeat(loanId));
  }
  if (MEETING_KEYS.includes(key)) {
    const meeting: Meeting | null = yield select(currentMeeting);
    if (meeting) yield put(collectRequests.fetchMeeting(meeting.centerId));
  }
}

export default function* collectSaga() {
  yield takeLatest(collectRequests.fetchCollections.type, fetchCollections);
  yield takeLatest(collectRequests.fetchLoan.type, fetchLoan);
  yield takeLatest(collectRequests.fetchCash.type, fetchCash);
  yield takeLatest(collectRequests.fetchPayoff.type, fetchPayoff);
  yield takeLatest(collectRequests.fetchMeetings.type, fetchMeetings);
  yield takeLatest(collectRequests.fetchMeeting.type, fetchMeeting);
  yield takeLatest(collectRequests.fetchRepeat.type, fetchRepeat);
  yield takeLatest(collectRequests.fetchReceipts.type, fetchReceipts);
  yield takeLatest(collectRequests.fetchMeetingHistory.type, fetchMeetingHistory);
  // Saves: a double tap while one runs is ignored.
  yield takeLeading(collectRequests.pay.type, pay);
  yield takeLeading(collectRequests.checkPayment.type, checkPayment);
  yield takeLeading(collectRequests.dropPayment.type, dropPayment);
  yield takeLeading(collectRequests.deposit.type, deposit);
  yield takeLeading(collectRequests.checkDeposit.type, checkDeposit);
  yield takeLeading(collectRequests.dropDeposit.type, dropDeposit);
  yield takeLeading(collectRequests.payoff.type, payoff);
  yield takeLeading(collectRequests.markAttendance.type, markAttendance);
  yield takeLeading(collectRequests.closeMeeting.type, closeMeeting);
  yield takeLeading(collectRequests.followup.type, followup);
  yield takeLeading(collectRequests.checkFollowup.type, checkFollowup);
  yield takeLeading(collectRequests.startRepeat.type, startRepeat);
  yield takeEvery(collectActions.apiFail.type, refreshStale);
}
