import { call, put, takeLatest, takeLeading } from 'redux-saga/effects';
import { homeApi } from '../../Request/home/homeApi';
import { sessionCleared } from '../../Slice/auth/authSlice';
import { homeActions, homeRequests } from '../../Slice/home/homeSlice';
import { ApiRequestAction } from '../../TypeRequest/common/apiTypes';
import { HomeData, NotificationList } from '../../TypeRequest/home/homeTypes';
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

function* fetchNotifications(action: ApiRequestAction<void, NotificationList>) {
  yield* runApi(homeActions, 'fetchNotifications', action.meta, function* () {
    const list: NotificationList = yield call(homeApi.notifications);
    yield put(homeActions.notificationsLoaded(list));
    return list;
  });
}

function* readNotifications(action: ApiRequestAction<number, { upTo: number }>) {
  yield* runApi(homeActions, 'readNotifications', action.meta, function* () {
    const res: { upTo: number } = yield call(homeApi.readNotifications, action.payload);
    yield put(homeActions.unreadCounted(0));
    return res;
  });
}

export default function* homeSaga() {
  yield takeLatest(homeRequests.fetchNotifications.type, fetchNotifications);
  yield takeLeading(homeRequests.readNotifications.type, readNotifications);
  yield takeLatest([homeRequests.fetchHome.type, sessionCleared.type], fetchHome);
}
