import { PayloadAction } from '@reduxjs/toolkit';
import { put, select, takeEvery, takeLatest, takeLeading } from 'redux-saga/effects';
import { spotIfKnown } from '../../../common/utils/location';
import { isSessionError } from '../../Helper/common/apiHelper';
import { payoutApi } from '../../Request/payout';
import { payoutActions, PayoutApiKey, payoutRequests } from '../../Slice/payout/payoutSlice';
import type { RootState } from '../../Store';
import { ApiError } from '../../TypeRequest/common/apiTypes';
import { BankAccountBody, ConditionEvidenceArgs, MandateBody, RepaymentModeCode } from '../../TypeRequest/payout';
import { fetchLoans } from './customerLoansSaga';
import { fetchPapers, papersSave } from './papersSaga';
import { fetchDeclaration, signDeclaration } from './declarationSaga';
import { fetchPayouts } from './payoutsSaga';
export * from './common';

const PAPER_CALLS: PayoutApiKey[] = [
  'addBankAccount', 'setRepaymentMode', 'sendAgreement', 'resendAgreement', 'startMandate', 'resendMandate', 'refreshPapers', 'sendConditionPhoto',
];

/** A refusal that says the screen is out of date: read it again. */
function* refreshStale({ payload }: PayloadAction<{ key: PayoutApiKey; error: ApiError }>) {
  const { key, error } = payload;
  if (error.status === 0 || isSessionError(error)) return;
  const id: number | null = yield select((s: RootState) => s.payout.customerId);
  // 409: another state than the screen shows (payout started, agreement signed, link expired). 404: the condition is gone.
  if (id !== null && PAPER_CALLS.includes(key) && (error.status === 409 || error.status === 404)) yield put(payoutRequests.fetchPapers(id));
  if (key === 'signDeclaration' && error.status === 409) {
    const centerId: number | undefined = yield select((s: RootState) => s.payout.declaration?.center.id);
    if (centerId !== undefined) yield put(payoutRequests.fetchDeclaration(centerId));
  }
}

export default function* payoutSaga() {
  yield takeLatest(payoutRequests.fetchLoans.type, fetchLoans);
  yield takeLatest(payoutRequests.fetchPapers.type, fetchPapers);
  yield takeLatest(payoutRequests.fetchDeclaration.type, fetchDeclaration);
  yield takeLatest(payoutRequests.fetchPayouts.type, fetchPayouts);
  yield takeLeading(payoutRequests.addBankAccount.type, papersSave<BankAccountBody>('addBankAccount', payoutApi.addBankAccount));
  yield takeLeading(payoutRequests.setRepaymentMode.type, papersSave<RepaymentModeCode>('setRepaymentMode', payoutApi.setRepaymentMode));
  yield takeLeading(payoutRequests.sendAgreement.type, papersSave<void>('sendAgreement', payoutApi.sendAgreement));
  yield takeLeading(payoutRequests.resendAgreement.type, papersSave<void>('resendAgreement', payoutApi.resendAgreement));
  yield takeLeading(payoutRequests.startMandate.type, papersSave<MandateBody>('startMandate', payoutApi.startMandate));
  yield takeLeading(payoutRequests.resendMandate.type, papersSave<void>('resendMandate', payoutApi.resendMandate));
  yield takeLeading(payoutRequests.refreshPapers.type, papersSave<void>('refreshPapers', payoutApi.refreshPapers));
  yield takeLeading(
    payoutRequests.sendConditionPhoto.type,
    papersSave<ConditionEvidenceArgs>('sendConditionPhoto', async (id, { conditionId, file }) =>
      payoutApi.sendConditionPhoto(id, conditionId, file, await spotIfKnown()),
    ),
  );
  yield takeLeading(payoutRequests.signDeclaration.type, signDeclaration);
  yield takeEvery(payoutActions.apiFail.type, refreshStale);
}
