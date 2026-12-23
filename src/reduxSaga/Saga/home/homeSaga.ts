import { all, call, put, takeLatest } from 'redux-saga/effects';
import { hasCode, toApiError } from '../../Helper/common/apiHelper';
import { centerApi } from '../../Request/center/centerApi';
import { collectApi } from '../../Request/collect';
import { customersApi } from '../../Request/customers/customersApi';
import { payoutApi } from '../../Request/payout';
import { sessionCleared } from '../../Slice/auth/authSlice';
import { homeActions, HomeParts, homeRequests } from '../../Slice/home/homeSlice';
import { ApiError, ApiRequestAction } from '../../TypeRequest/common/apiTypes';
import { runApi } from '../common/apiSaga';

const PARTS: (() => Promise<Partial<HomeParts>>)[] = [
  async () => {
    const page = await customersApi.list({ segment: 'onboarding', limit: 50 });
    return { customers: { items: page.items, total: page.total, more: page.nextCursor !== null } };
  },
  async () => ({ applications: (await customersApi.list({ segment: 'applications', limit: 1 })).counts ?? null }),
  async () => ({ centers: (await centerApi.getCenters()).items }),
  async () => ({ collections: await collectApi.getCollections({ view: 'all' }) }),
  async () => ({ payouts: await payoutApi.getPayouts({ status: 'pending' }) }),
];

/** Each part is shown as soon as it is there; one that fails keeps its last numbers. FORBIDDEN: the role does not have that part. */
function* loadPart(part: () => Promise<Partial<HomeParts>>): Generator<unknown, ApiError | null, any> {
  try {
    yield put(homeActions.partLoaded(yield call(part)));
    return null;
  } catch (e) {
    const error = toApiError(e);
    return hasCode(error, 'FORBIDDEN') ? null : error;
  }
}

function* fetchHome(action: ApiRequestAction<void, void>) {
  // The logout only stops a load that is still running: its answers belong to the agent who left.
  if (action.type === sessionCleared.type) return;
  yield* runApi(homeActions, 'fetchHome', action.meta, function* () {
    const errors: (ApiError | null)[] = yield all(PARTS.map(part => call(loadPart, part)));
    const error = errors.find(Boolean);
    if (error) throw error;
    yield put(homeActions.allLoaded(Date.now()));
  });
}

export default function* homeSaga() {
  yield takeLatest([homeRequests.fetchHome.type, sessionCleared.type], fetchHome);
}
