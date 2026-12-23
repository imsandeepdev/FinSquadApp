/** Collection · overdue follow-up (73), kept on the phone until a definite answer; repeat loan (75, 76). */
import { call, put } from 'redux-saga/effects';
import { newClientRef, pendingFollowupKey } from '../../Helper/collect/collectHelper';
import { collectApi } from '../../Request/collect';
import { collectActions } from '../../Slice/collect/collectSlice';
import { onboardingActions } from '../../Slice/onboarding/onboardingSlice';
import { ApiRequestAction } from '../../TypeRequest/common/apiTypes';
import { FollowupBody, FollowupForm, FollowupResponse, RepeatOffer } from '../../TypeRequest/collect';
import { CustomerFile } from '../../TypeRequest/onboarding';
import { clientError, runApi } from '../common/apiSaga';
import { readPending, saveOnce, userId } from './common';

function* sendFollowup(loanId: number, body: FollowupBody) {
  const key: string = pendingFollowupKey(yield* userId(), loanId);
  const res: FollowupResponse = yield* saveOnce(key, body, kept => collectActions.followupPending({ loanId, body: kept }), () => collectApi.followup(loanId, body));
  yield put(collectActions.loanLoaded(res.loan));
  return res;
}

/** The kept call or visit of the loan, into the store: the sheet opens locked on it. */
export function* readFollowup(loanId: number) {
  const kept: FollowupBody | null = yield* readPending<FollowupBody>(pendingFollowupKey(yield* userId(), loanId));
  yield put(collectActions.followupPending({ loanId, body: kept }));
  return kept;
}

export function* followup(action: ApiRequestAction<{ loanId: number; form: FollowupForm }, FollowupResponse>) {
  yield* runApi(collectActions, 'followup', action.meta, function* () {
    const { loanId, form } = action.payload;
    if (yield* readFollowup(loanId)) throw clientError('PENDING_STORAGE', 'Send the last call or visit again first: its answer has not come yet.');
    return (yield* sendFollowup(loanId, { ...form, clientRef: newClientRef() })) as FollowupResponse;
  });
}

export function* checkFollowup(action: ApiRequestAction<number, FollowupResponse>) {
  yield* runApi(collectActions, 'checkFollowup', action.meta, function* () {
    const body: FollowupBody | null = yield* readFollowup(action.payload);
    if (!body) throw clientError('PENDING_STORAGE', 'There is no open call or visit.');
    return (yield* sendFollowup(action.payload, body)) as FollowupResponse;
  });
}

export function* fetchRepeat(action: ApiRequestAction<number, RepeatOffer>) {
  yield* runApi(collectActions, 'fetchRepeat', action.meta, function* () {
    const res: RepeatOffer = yield call(collectApi.getRepeat, action.payload);
    yield put(collectActions.repeatLoaded(res));
    return res;
  });
}

export function* startRepeat(action: ApiRequestAction<number, CustomerFile>) {
  yield* runApi(collectActions, 'startRepeat', action.meta, function* () {
    const file: CustomerFile = yield call(collectApi.startRepeat, action.payload);
    yield put(onboardingActions.fileLoaded(file));
    return file;
  });
}
