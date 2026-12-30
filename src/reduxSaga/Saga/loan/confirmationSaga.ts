/** Loan · loan confirmation: KFS, OTP, confirm, decline (36 to 39). */
import { call, put, select } from 'redux-saga/effects';
import { missingLoanConsents } from '../../Helper/loan/loanHelper';
import { loanApi } from '../../Request/loan';
import { loanActions } from '../../Slice/loan/loanSlice';
import { onboardingActions } from '../../Slice/onboarding/onboardingSlice';
import type { RootState } from '../../Store';
import { ApiRequestAction } from '../../TypeRequest/common/apiTypes';
import { ConfirmationOtpResponse, ConfirmationView, ConfirmBody, ConfirmResponse, DeclineBody } from '../../TypeRequest/loan';
import { CustomerFile } from '../../TypeRequest/onboarding';
import { spotIfKnown } from '../../../common/utils/location';
import { clientError, runApi } from '../common/apiSaga';
import { customerId } from '../onboarding';

export function* fetchConfirmation(action: ApiRequestAction<string | void, ConfirmationView>) {
  yield* runApi(loanActions, 'fetchConfirmation', action.meta, function* () {
    const id: number = yield* customerId();
    const current: string = yield select((s: RootState) => s.loan.language);
    const language = action.payload || current;
    const res: ConfirmationView = yield call(loanApi.getConfirmation, id, language);
    yield put(loanActions.confirmationLoaded({ view: res, language }));
    return res;
  });
}

export function* sendConfirmationOtp(action: ApiRequestAction<void, ConfirmationOtpResponse>) {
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

export function* confirmLoan(action: ApiRequestAction<ConfirmBody, ConfirmResponse>) {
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

export function* declineLoan(action: ApiRequestAction<DeclineBody, CustomerFile>) {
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
