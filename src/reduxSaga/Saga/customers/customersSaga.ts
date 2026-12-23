import { call, put, select, takeLatest, takeLeading } from 'redux-saga/effects';
import { customersApi } from '../../Request/customers/customersApi';
import { customersActions, customersRequests } from '../../Slice/customers/customersSlice';
import type { RootState } from '../../Store';
import { ApiRequestAction } from '../../TypeRequest/common/apiTypes';
import { CustomerListQuery, CustomerListResponse } from '../../TypeRequest/customers/customersTypes';
import { runApi } from '../common/apiSaga';

function* fetchCustomers(action: ApiRequestAction<CustomerListQuery, CustomerListResponse>) {
  yield* runApi(customersActions, 'fetchCustomers', action.meta, function* () {
    const query = { ...action.payload, before: undefined };
    const page: CustomerListResponse = yield call(customersApi.list, query);
    yield put(customersActions.listLoaded({ query, page }));
    return page;
  });
}

function* fetchMoreCustomers(action: ApiRequestAction<void, CustomerListResponse>) {
  yield* runApi(customersActions, 'fetchMoreCustomers', action.meta, function* () {
    const { query, nextCursor }: RootState['customers'] = yield select((s: RootState) => s.customers);
    // No more pages: answer with an empty page instead of calling the server.
    if (nextCursor === null) return { items: [], total: 0, nextCursor: null } as CustomerListResponse;
    const page: CustomerListResponse = yield call(customersApi.list, { ...query, before: nextCursor });
    yield put(customersActions.pageAppended(page));
    return page;
  });
}

export default function* customersSaga() {
  // Tab / chip / search changes: only the latest list counts.
  yield takeLatest(customersRequests.fetchCustomers.type, fetchCustomers);
  // Scroll end fires repeatedly: one page at a time.
  yield takeLeading(customersRequests.fetchMoreCustomers.type, fetchMoreCustomers);
}
