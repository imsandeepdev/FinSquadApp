import { PayloadAction } from '@reduxjs/toolkit';
import { call, put, takeEvery, takeLatest, takeLeading } from 'redux-saga/effects';
import { centerApi } from '../../Request/center/centerApi';
import { centerActions, centerRequests } from '../../Slice/center/centerSlice';
import { onboardingActions } from '../../Slice/onboarding/onboardingSlice';
import { ApiError, ApiRequestAction } from '../../TypeRequest/common/apiTypes';
import { Center, CenterBody, CenterQuery, ListResponse, Village } from '../../TypeRequest/center/centerTypes';
import { CustomerFile } from '../../TypeRequest/onboarding';
import { runApi } from '../common/apiSaga';
import { customerId, refreshStaleFile } from '../onboarding';

function* fetchVillages(action: ApiRequestAction<void, Village[]>) {
  yield* runApi(centerActions, 'fetchVillages', action.meta, function* () {
    const res: ListResponse<Village> = yield call(centerApi.getVillages);
    const items = res?.items ?? [];
    yield put(centerActions.villagesLoaded(items));
    return items;
  });
}

function* fetchCenters(action: ApiRequestAction<CenterQuery | void, Center[]>) {
  yield* runApi(centerActions, 'fetchCenters', action.meta, function* () {
    const res: ListResponse<Center> = yield call(centerApi.getCenters, action.payload || undefined);
    const items = res?.items ?? [];
    yield put(centerActions.centersLoaded(items));
    return items;
  });
}

function* createCenter(action: ApiRequestAction<CenterBody, Center>) {
  yield* runApi(centerActions, 'createCenter', action.meta, function* () {
    const res: Center = yield call(centerApi.createCenter, action.payload);
    yield put(centerActions.centerLoaded(res));
    return res;
  });
}

function* fetchCenter(action: ApiRequestAction<number, Center>) {
  yield* runApi(centerActions, 'fetchCenter', action.meta, function* () {
    const res: Center = yield call(centerApi.getCenter, action.payload);
    yield put(centerActions.centerLoaded(res));
    return res;
  });
}

function* updateCenter(action: ApiRequestAction<{ centerId: number; body: CenterBody }, Center>) {
  yield* runApi(centerActions, 'updateCenter', action.meta, function* () {
    const res: Center = yield call(centerApi.updateCenter, action.payload.centerId, action.payload.body);
    yield put(centerActions.centerLoaded(res));
    return res;
  });
}

function* assignCenter(action: ApiRequestAction<number, CustomerFile>) {
  yield* runApi(centerActions, 'assignCenter', action.meta, function* () {
    const id: number = yield* customerId();
    const res: CustomerFile = yield call(centerApi.assignCenter, id, action.payload);
    yield put(onboardingActions.fileLoaded(res));
    return res;
  });
}

/** 24 to 26 CENTER_NOT_FOUND: gone, or another agent's. Read the list again. */
function* refreshCenters({ payload }: PayloadAction<{ error: ApiError }>) {
  if (payload.error.code === 'CENTER_NOT_FOUND') yield put(centerRequests.fetchCenters());
}

export default function* centerSaga() {
  yield takeLatest(centerRequests.fetchVillages.type, fetchVillages);
  yield takeLatest(centerRequests.fetchCenters.type, fetchCenters);
  yield takeLeading(centerRequests.createCenter.type, createCenter);
  yield takeLatest(centerRequests.fetchCenter.type, fetchCenter);
  yield takeLeading(centerRequests.updateCenter.type, updateCenter);
  yield takeLeading(centerRequests.assignCenter.type, assignCenter);
  yield takeEvery(centerActions.apiFail.type, refreshCenters);
  yield takeEvery(centerActions.apiFail.type, refreshStaleFile);
}
