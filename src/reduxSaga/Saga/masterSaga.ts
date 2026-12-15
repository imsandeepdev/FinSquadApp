import { call, put, takeLatest } from 'redux-saga/effects';
import { masterApi } from '../Request/masterApi';
import { masterActions, masterRequests } from '../Slice/masterSlice';
import { ApiRequestAction } from '../TypeRequest';
import { ConsentTextsResponse, Lookups, Pincode } from '../TypeRequest/masterTypes';
import { runApi } from './apiSaga';

function* fetchLookups(action: ApiRequestAction<void, Lookups>) {
  yield* runApi(masterActions, 'fetchLookups', action.meta, function* () {
    const res: Lookups = yield call(masterApi.lookups);
    yield put(masterActions.lookupsLoaded(res));
    return res;
  });
}

function* checkPincode(action: ApiRequestAction<string, Pincode>) {
  yield* runApi(masterActions, 'checkPincode', action.meta, function* () {
    // Drop the previous PIN's result so it never shows under a new PIN.
    yield put(masterActions.pincodeLoaded(null));
    const res: Pincode = yield call(masterApi.pincode, action.payload);
    yield put(masterActions.pincodeLoaded(res));
    return res;
  });
}

function* fetchConsentTexts(action: ApiRequestAction<string | void, ConsentTextsResponse>) {
  yield* runApi(masterActions, 'fetchConsentTexts', action.meta, function* () {
    const res: ConsentTextsResponse = yield call(masterApi.consentTexts, action.payload || undefined);
    yield put(masterActions.consentTextsLoaded(res.items));
    return res;
  });
}

export default function* masterSaga() {
  yield takeLatest(masterRequests.fetchLookups.type, fetchLookups);
  // Latest PIN wins while the agent edits the field.
  yield takeLatest(masterRequests.checkPincode.type, checkPincode);
  yield takeLatest(masterRequests.fetchConsentTexts.type, fetchConsentTexts);
}
