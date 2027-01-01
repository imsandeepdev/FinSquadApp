import { all, fork } from 'redux-saga/effects';
import authSaga from './auth/authSaga';
import branchSaga from './branch';
import centerSaga from './center/centerSaga';
import collectSaga from './collect';
import customersSaga from './customers/customersSaga';
import groupSaga from './group/groupSaga';
import homeSaga from './home/homeSaga';
import loanSaga from './loan';
import masterSaga from './master/masterSaga';
import onboardingSaga from './onboarding';
import payoutSaga from './payout';

export default function* rootSaga() {
  yield all(
    [authSaga, masterSaga, onboardingSaga, customersSaga, loanSaga, centerSaga, groupSaga, payoutSaga, collectSaga, homeSaga, branchSaga].map(saga => fork(saga)),
  );
}
