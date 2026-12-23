import { PayloadAction } from '@reduxjs/toolkit';
import { put, select, takeEvery, takeLatest, takeLeading } from 'redux-saga/effects';
import { spotIfKnown } from '../../../utils/location';
import { isSessionError } from '../../Helper/common/apiHelper';
import { payoutApi } from '../../Request/payout';
import { payoutActions, PayoutApiKey, payoutRequests } from '../../Slice/payout/payoutSlice';
import type { RootState } from '../../Store';
import { ApiError } from '../../TypeRequest/common/apiTypes';
import { BankAccountBody, ConditionEvidenceArgs, MandateBody, RepaymentModeCode } from '../../TypeRequest/payout';
import { fetchLoans } from './customerLoansSaga';
import { coApplicantCreditCheck, fetchCoApplicant, sendCoApplicantAadhaar, sendCoApplicantOtp, verifyCoApplicantAadhaar, verifyCoApplicantOtp } from './coApplicantSaga';
import { fetchPapers, papersSave } from './papersSaga';
import { fetchDeclaration, signDeclaration } from './declarationSaga';
import { fetchPayouts } from './payoutsSaga';
export * from './common';

const CO_APPLICANT_CALLS: PayoutApiKey[] = [
  'sendCoApplicantOtp', 'verifyCoApplicantOtp', 'sendCoApplicantAadhaar', 'verifyCoApplicantAadhaar', 'coApplicantCreditCheck',
];

const PAPER_CALLS: PayoutApiKey[] = [
  'addBankAccount', 'setRepaymentMode', 'sendAgreement', 'resendAgreement', 'startMandate', 'resendMandate', 'refreshPapers', 'sendConditionPhoto',
];

/** 41 must be read again: the step is done elsewhere, its text changed, or the Aadhaar is another person's. */
const CO_APPLICANT_STALE = [
  'ALREADY_VERIFIED', 'STEP_OUT_OF_ORDER', 'CONSENT_VERSION_STALE', 'AADHAAR_MISMATCH', 'NO_CO_APPLICANT', 'PAYOUT_STARTED', 'LOAN_RUNNING',
];

/** A refusal that says the screen is out of date: read it again. */
function* refreshStale({ payload }: PayloadAction<{ key: PayoutApiKey; error: ApiError }>) {
  const { key, error } = payload;
  if (error.status === 0 || isSessionError(error)) return;
  const id: number | null = yield select((s: RootState) => s.payout.customerId);
  if (CO_APPLICANT_CALLS.includes(key)) {
    if (['AADHAAR_MISMATCH', 'VERIFICATION_NOT_FOUND', 'VERIFICATION_NOT_PENDING'].includes(error.code)) yield put(payoutActions.aadhaarOtpSent(null));
    if (id !== null && CO_APPLICANT_STALE.includes(error.code)) yield put(payoutRequests.fetchCoApplicant(id));
  }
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
  yield takeLatest(payoutRequests.fetchCoApplicant.type, fetchCoApplicant);
  yield takeLatest(payoutRequests.fetchDeclaration.type, fetchDeclaration);
  yield takeLatest(payoutRequests.fetchPayouts.type, fetchPayouts);
  yield takeLeading(payoutRequests.sendCoApplicantOtp.type, sendCoApplicantOtp);
  yield takeLeading(payoutRequests.verifyCoApplicantOtp.type, verifyCoApplicantOtp);
  yield takeLeading(payoutRequests.sendCoApplicantAadhaar.type, sendCoApplicantAadhaar);
  yield takeLeading(payoutRequests.verifyCoApplicantAadhaar.type, verifyCoApplicantAadhaar);
  yield takeLeading(payoutRequests.coApplicantCreditCheck.type, coApplicantCreditCheck);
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
