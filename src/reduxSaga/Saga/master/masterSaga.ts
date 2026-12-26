import { call, put, select, takeLatest } from 'redux-saga/effects';
import { masterApi } from '../../Request/master/masterApi';
import { masterActions, masterRequests } from '../../Slice/master/masterSlice';
import type { RootState } from '../../Store';
import { ApiRequestAction } from '../../TypeRequest/common/apiTypes';
import { ConsentTextsResponse, Lookups, Pincode } from '../../TypeRequest/master/masterTypes';
import { runApi } from '../common/apiSaga';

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
    const current: string = yield select((s: RootState) => s.master.consentLanguage);
    const language = action.payload || current;
    const res: ConsentTextsResponse = yield call(masterApi.consentTexts, language);
    yield put(masterActions.consentTextsLoaded({ items: res.items, language }));
    return res;
  });
}

export default function* masterSaga() {
  yield takeLatest(masterRequests.fetchLookups.type, fetchLookups);
  // Latest PIN wins while the agent edits the field.
  yield takeLatest(masterRequests.checkPincode.type, checkPincode);
  yield takeLatest(masterRequests.fetchConsentTexts.type, fetchConsentTexts);
}
