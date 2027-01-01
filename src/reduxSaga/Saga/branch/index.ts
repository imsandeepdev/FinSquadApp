/**
 * The branch's part of the app (APIs 94 to 153). Every request runs the same way: call the API, keep the answer where the slice
 * says (`KEPT`), tell the screen. Nothing is sent again by itself: an approval needs internet and is given once.
 */
import { all, call, put, select, takeEvery, takeLatest } from 'redux-saga/effects';
import { keepPending, loadPending } from '../../Config';
import { hasCode, isNetworkError, toApiError } from '../../Helper/common/apiHelper';
import { branchApi, BranchApiKey } from '../../Request/branch';
import { branchActions, branchRequests, KEPT } from '../../Slice/branch/branchSlice';
import type { RootState } from '../../Store';
import { ApiRequestAction } from '../../TypeRequest/common/apiTypes';
import { runApi } from '../common/apiSaga';

/** Kept on the phone for a start without internet: the menu and the last Home, of this person only. */
const OFFLINE: Partial<Record<BranchApiKey, string>> = { fetchMenu: 'branch.menu', fetchHome: 'branch.home' };
const offlineKey = (name: string, userId: number | undefined) => `${name}.${userId ?? 0}`;

function* request(key: BranchApiKey, action: ApiRequestAction<unknown, unknown>) {
  const name = (KEPT as Partial<Record<BranchApiKey, (typeof KEPT)[keyof typeof KEPT]>>)[key];
  const userId: number | undefined = yield select((s: RootState) => s.auth.user?.id);
  const offline = OFFLINE[key];
  yield* runApi(branchActions, key, action.meta, function* () {
    let answer: unknown;
    try {
      answer = yield call(branchApi[key] as (arg: unknown) => Promise<unknown>, action.payload);
    } catch (e) {
      const error = toApiError(e);
      // A right was taken on the panel: the menu is read again, so the line or button goes without a new login.
      if (hasCode(error, 'FORBIDDEN') && key !== 'fetchMenu') yield put(branchRequests.fetchMenu());
      const last: unknown = offline && isNetworkError(error) ? yield call(loadPending, offlineKey(offline, userId)) : null;
      if (!last) throw e;
      answer = last;
    }
    if (name) yield put(branchActions.kept({ name, value: answer }));
    if (offline) yield call(() => keepPending(offlineKey(offline, userId), answer).catch(() => undefined));
    return answer;
  });
}

export default function* branchSaga() {
  yield all(
    (Object.keys(branchApi) as BranchApiKey[]).map(key =>
      // A read asked again while the last one runs: only the newest answer counts. A save is never dropped.
      (key.startsWith('fetch') ? takeLatest : takeEvery)(branchRequests[key].type, function* (action: ApiRequestAction<unknown, unknown>) {
        yield* request(key, action);
      }),
    ),
  );
}
