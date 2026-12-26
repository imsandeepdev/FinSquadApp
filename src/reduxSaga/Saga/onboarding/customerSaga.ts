/** Onboarding · new customer, open and fix the customer file (5, customer file, PATCH). */
import { call, put } from 'redux-saga/effects';
import { onboardingApi } from '../../Request/onboarding';
import { onboardingActions } from '../../Slice/onboarding/onboardingSlice';
import { ApiRequestAction } from '../../TypeRequest/common/apiTypes';
import { CreateCustomerBody, CreateCustomerResponse, CustomerFile, UpdateCustomerBody } from '../../TypeRequest/onboarding';
import { runApi } from '../common/apiSaga';
import { customerId, storeFile } from './common';

export function* createCustomer(action: ApiRequestAction<CreateCustomerBody, CreateCustomerResponse>) {
  yield* runApi(onboardingActions, 'createCustomer', action.meta, function* () {
    const res: CreateCustomerResponse = yield call(onboardingApi.createCustomer, action.payload);
    yield put(onboardingActions.fileLoaded(res));
    yield put(onboardingActions.resumedSet(!!res.resumed));
    return res;
  });
}

export function* getCustomer(action: ApiRequestAction<number, CustomerFile>) {
  yield* runApi(onboardingActions, 'getCustomer', action.meta, function* () {
    const res: CustomerFile = yield call(onboardingApi.getCustomer, action.payload);
    yield put(onboardingActions.fileLoaded(res));
    return res;
  });
}

export function* updateCustomer(action: ApiRequestAction<UpdateCustomerBody, CustomerFile>) {
  yield* runApi(onboardingActions, 'updateCustomer', action.meta, function* () {
    const id: number = yield* customerId();
    const res: unknown = yield call(onboardingApi.updateCustomer, id, action.payload);
    return (yield* storeFile(res, id)) as CustomerFile;
  });
}
