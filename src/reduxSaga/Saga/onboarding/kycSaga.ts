/** Onboarding · Voter ID, PAN and documents (14, 15). */
import { call, put } from 'redux-saga/effects';
import { onboardingApi } from '../../Request/onboarding';
import { onboardingActions } from '../../Slice/onboarding/onboardingSlice';
import { ApiRequestAction } from '../../TypeRequest/common/apiTypes';
import { CustomerFile, DocumentType, DocumentUploadArgs, KycIdsBody, KycIdsResponse } from '../../TypeRequest/onboarding';
import { runApi } from '../common/apiSaga';
import { customerId, fileSave, storeFile } from './common';

export function* saveKycIds(action: ApiRequestAction<KycIdsBody, KycIdsResponse>) {
  yield* runApi(onboardingActions, 'saveKycIds', action.meta, function* () {
    const id: number = yield* customerId();
    const res: KycIdsResponse = yield call(onboardingApi.saveKycIds, id, action.payload);
    yield put(onboardingActions.fileLoaded(res));
    yield put(onboardingActions.panMessageSet(res.panMessage ?? null));
    return res;
  });
}

export function* deleteDocument(action: ApiRequestAction<DocumentType, CustomerFile>) {
  yield* runApi(onboardingActions, 'deleteDocument', action.meta, function* () {
    const id: number = yield* customerId();
    const res: unknown = yield call(onboardingApi.deleteDocument, id, action.payload);
    return (yield* storeFile(res, id)) as CustomerFile;
  });
}

export const uploadDocument = fileSave<DocumentUploadArgs>('uploadDocument', onboardingApi.uploadDocument);
