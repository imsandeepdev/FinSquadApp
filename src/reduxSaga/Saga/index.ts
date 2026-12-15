import { all, fork } from 'redux-saga/effects';
import authSaga from './authSaga';
import customersSaga from './customersSaga';
import masterSaga from './masterSaga';
import onboardingSaga from './onboardingSaga';

export default function* rootSaga() {
  yield all([fork(authSaga), fork(masterSaga), fork(onboardingSaga), fork(customersSaga)]);
}
