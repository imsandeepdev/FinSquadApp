/** Payout · center declaration (56, 57). */
import { call, put } from 'redux-saga/effects';
import { spotIfKnown } from '../../../common/utils/location';
import { payoutApi } from '../../Request/payout';
import { payoutActions } from '../../Slice/payout/payoutSlice';
import { ApiRequestAction } from '../../TypeRequest/common/apiTypes';
import { CenterDeclaration, DeclarationBody } from '../../TypeRequest/payout';
import { runApi } from '../common/apiSaga';

export function* fetchDeclaration(action: ApiRequestAction<number, CenterDeclaration>) {
  yield* runApi(payoutActions, 'fetchDeclaration', action.meta, function* () {
    const res: CenterDeclaration = yield call(payoutApi.getDeclaration, action.payload);
    yield put(payoutActions.declarationLoaded(res));
    return res;
  });
}

export function* signDeclaration(action: ApiRequestAction<DeclarationBody & { centerId: number }, CenterDeclaration>) {
  yield* runApi(payoutActions, 'signDeclaration', action.meta, function* () {
    const { centerId, ...body } = action.payload;
    const spot: Awaited<ReturnType<typeof spotIfKnown>> = yield call(spotIfKnown);
    const res: CenterDeclaration = yield call(payoutApi.signDeclaration, centerId, { ...spot, ...body });
    yield put(payoutActions.declarationLoaded(res));
    return res;
  });
}
