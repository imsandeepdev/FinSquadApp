import { PayloadAction } from '@reduxjs/toolkit';
import { call, put, select, takeEvery, takeLatest, takeLeading } from 'redux-saga/effects';
import { isSessionError } from '../Helper/apiHelper';
import { missingLoanConsents } from '../Helper/loanHelper';
import { loanApi } from '../Request/loanApi';
import { loanActions, LoanApiKey, loanRequests } from '../Slice/loanSlice';
import { onboardingActions } from '../Slice/onboardingSlice';
import type { RootState } from '../Store';
import { ApiError, ApiRequestAction } from '../TypeRequest';
import {
  ApplicationBody,
  ApplicationSaveResponse,
  ApplicationView,
  ConfirmationOtpResponse,
  ConfirmationView,
  ConfirmBody,
  ConfirmResponse,
  DeclineBody,
  IncomeBody,
  IncomeSaveResponse,
  IncomeView,
} from '../TypeRequest/loanTypes';
import { CustomerFile } from '../TypeRequest/onboardingTypes';
import { spotIfKnown } from '../../utils/location';
import { clientError, runApi } from './apiSaga';
import { customerId, refreshStaleFile } from './onboardingSaga';

function* fetchIncome(action: ApiRequestAction<void, IncomeView>) {
  yield* runApi(loanActions, 'fetchIncome', action.meta, function* () {
    const id: number = yield* customerId();
    const res: IncomeView = yield call(loanApi.getIncome, id);
    yield put(loanActions.incomeLoaded(res));
    return res;
  });
}

function* saveIncome(action: ApiRequestAction<IncomeBody, IncomeSaveResponse>) {
  yield* runApi(loanActions, 'saveIncome', action.meta, function* () {
    const id: number = yield* customerId();
    const { activities, householdExpenses } = action.payload;
    // The doc's limits, checked before the round trip.
    if (!activities.length || activities.length > 3) throw clientError('VALIDATION', 'Add 1 to 3 business activities.');
    if (!(householdExpenses.FOOD > 0)) throw clientError('VALIDATION', 'Enter the monthly food and groceries cost.');
    const res: IncomeSaveResponse = yield call(loanApi.saveIncome, id, action.payload);
    yield put(onboardingActions.fileLoaded(res));
    yield put(loanActions.incomeSaved(res));
    return res;
  });
}

function* fetchApplication(action: ApiRequestAction<void, ApplicationView>) {
  yield* runApi(loanActions, 'fetchApplication', action.meta, function* () {
    const id: number = yield* customerId();
    const res: ApplicationView = yield call(loanApi.getApplication, id);
    yield put(loanActions.applicationLoaded(res));
    return res;
  });
}

function* saveApplication(action: ApiRequestAction<ApplicationBody, ApplicationSaveResponse>) {
  yield* runApi(loanActions, 'saveApplication', action.meta, function* () {
    const id: number = yield* customerId();
    const res: ApplicationSaveResponse = yield call(loanApi.saveApplication, id, action.payload);
    yield put(onboardingActions.fileLoaded(res));
    yield put(loanActions.applicationSaved({ customerId: id, quote: res.quote ?? null, flags: res.flags ?? [] }));
    return res;
  });
}

function* fetchConfirmation(action: ApiRequestAction<string | void, ConfirmationView>) {
  yield* runApi(loanActions, 'fetchConfirmation', action.meta, function* () {
    const id: number = yield* customerId();
    const current: string = yield select((s: RootState) => s.loan.language);
    const language = action.payload || current;
    const res: ConfirmationView = yield call(loanApi.getConfirmation, id, language);
    yield put(loanActions.confirmationLoaded({ view: res, language }));
    return res;
  });
}

function* sendConfirmationOtp(action: ApiRequestAction<void, ConfirmationOtpResponse>) {
  yield* runApi(loanActions, 'sendConfirmationOtp', action.meta, function* () {
    const id: number = yield* customerId();
    const view: ConfirmationView | null = yield select((s: RootState) => s.loan.confirmation);
    // 37 answers SUBMIT_BLOCKED while anything is open; say which step instead of spending an OTP.
    if (view && !view.ready) throw clientError('SUBMIT_BLOCKED', view.errors[0]?.message ?? 'Finish the earlier steps first.');
    const language: string = yield select((s: RootState) => s.loan.language);
    const res: ConfirmationOtpResponse = yield call(loanApi.sendConfirmationOtp, id, language);
    yield put(loanActions.confirmationOtpSent(res));
    return res;
  });
}

function* confirmLoan(action: ApiRequestAction<ConfirmBody, ConfirmResponse>) {
  yield* runApi(loanActions, 'confirmLoan', action.meta, function* () {
    const id: number = yield* customerId();
    const view: ConfirmationView | null = yield select((s: RootState) => s.loan.confirmation);
    if (view && missingLoanConsents(action.payload.consents, view.consents).length) {
      throw clientError('CONSENT_REQUIRED', 'Tick every consent first.');
    }
    if (!action.payload.signatures?.borrower?.image) throw clientError('VALIDATION', 'The borrower must sign first.');
    const spot: Awaited<ReturnType<typeof spotIfKnown>> = yield call(spotIfKnown);
    const res: ConfirmResponse = yield call(loanApi.confirm, id, { ...spot, ...action.payload });
    yield put(onboardingActions.fileLoaded(res));
    yield put(loanActions.confirmationClosed());
    return res;
  });
}

function* declineLoan(action: ApiRequestAction<DeclineBody, CustomerFile>) {
  yield* runApi(loanActions, 'declineLoan', action.meta, function* () {
    const id: number = yield* customerId();
    const { reason, note } = action.payload;
    if (reason === 'OTHER' && (note?.trim().length ?? 0) < 5) throw clientError('VALIDATION', 'Write the reason (at least 5 letters).');
    const res: CustomerFile = yield call(loanApi.decline, id, action.payload);
    yield put(onboardingActions.fileLoaded(res));
    yield put(loanActions.confirmationClosed());
    return res;
  });
}

/**
 * Errors that mean the screen's data is out of date: read it again so the agent sees the current state.
 * Any refusal of 37 / 38 -> 36 (a new blocker, new terms or new consent texts); 20 refused -> 19 (the scheme's settings may have changed).
 */
function* refreshStale({ payload }: PayloadAction<{ key: LoanApiKey; error: ApiError }>) {
  const { key, error } = payload;
  if (error.status === 0 || isSessionError(error)) return;
  if (key === 'confirmLoan' || key === 'sendConfirmationOtp') yield put(loanRequests.fetchConfirmation());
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
