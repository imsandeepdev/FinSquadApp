import { call, put, takeLatest } from 'redux-saga/effects';
import { homeApi } from '../../Request/home/homeApi';
import { sessionCleared } from '../../Slice/auth/authSlice';
import { homeActions, homeRequests } from '../../Slice/home/homeSlice';
import { ApiRequestAction } from '../../TypeRequest/common/apiTypes';
import { HomeData } from '../../TypeRequest/home/homeTypes';
import { runApi } from '../common/apiSaga';

function* fetchHome(action: ApiRequestAction<void, HomeData>) {
  // The logout only stops a load that is still running: its answer belongs to the agent who left.
  if (action.type === sessionCleared.type) return;
  yield* runApi(homeActions, 'fetchHome', action.meta, function* () {
    const data: HomeData = yield call(homeApi.get);
    yield put(homeActions.homeLoaded({ data, at: Date.now() }));
    return data;
  });
}

export default function* homeSaga() {
  yield takeLatest([homeRequests.fetchHome.type, sessionCleared.type], fetchHome);
}
