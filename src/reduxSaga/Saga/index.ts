import { all, fork } from 'redux-saga/effects';
import authSaga from './authSaga';
import centerSaga from './centerSaga';
import customersSaga from './customersSaga';
import groupSaga from './groupSaga';
import loanSaga from './loanSaga';
import masterSaga from './masterSaga';
import onboardingSaga from './onboardingSaga';

export default function* rootSaga() {
  yield all([fork(authSaga), fork(masterSaga), fork(onboardingSaga), fork(customersSaga), fork(loanSaga), fork(centerSaga), fork(groupSaga)]);
}
