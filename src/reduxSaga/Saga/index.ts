import { all, fork } from 'redux-saga/effects';
import authSaga from './authSaga';
import centerSaga from './centerSaga';
import collectSaga from './collectSaga';
import customersSaga from './customersSaga';
import groupSaga from './groupSaga';
import homeSaga from './homeSaga';
import loanSaga from './loanSaga';
import masterSaga from './masterSaga';
import onboardingSaga from './onboardingSaga';
import payoutSaga from './payoutSaga';

export default function* rootSaga() {
  yield all(
    [authSaga, masterSaga, onboardingSaga, customersSaga, loanSaga, centerSaga, groupSaga, payoutSaga, collectSaga, homeSaga].map(saga => fork(saga)),
  );
}
