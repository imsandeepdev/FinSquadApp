import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import { StatusMap } from '../../TypeRequest/common/apiTypes';
import {
  ApplicationCounts,
  CustomerListItem,
  CustomerListQuery,
  CustomerListResponse,
} from '../../TypeRequest/customers/customersTypes';
import { apiAction, statusReducers } from '../common/apiStatus';
import { sessionCleared } from '../auth/authSlice';

export const customersRequests = {
  /** First page for a tab / chip / search. Replaces the list. */
  fetchCustomers: apiAction<CustomerListQuery, CustomerListResponse>('customers/fetchCustomers'),
  /** Next page with the saved query and nextCursor. Appends. */
  fetchMoreCustomers: apiAction<void, CustomerListResponse>('customers/fetchMoreCustomers'),
};

export type CustomersApiKey = keyof typeof customersRequests;

export interface CustomersState {
  items: CustomerListItem[];
  total: number;
  nextCursor: number | null;
  counts: ApplicationCounts | null;
  /** A stage list (Home tile): the stage over all centers and the center chips. */
  stage: CustomerListResponse['stage'] | null;
  centers: CustomerListResponse['centers'] | null;
  /** Query of the list on screen, reused for the next page. */
  query: CustomerListQuery;
  status: StatusMap<CustomersApiKey>;
}

const initialState: CustomersState = { items: [], total: 0, nextCursor: null, counts: null, stage: null, centers: null, query: {}, status: {} };

const customersSlice = createSlice({
  name: 'customers',
  initialState,
  reducers: {
    ...statusReducers<CustomersApiKey>(),
    listLoaded(state, { payload }: PayloadAction<{ query: CustomerListQuery; page: CustomerListResponse }>) {
      state.query = payload.query;
      state.items = payload.page.items;
      state.total = payload.page.total;
      state.nextCursor = payload.page.nextCursor;
      state.counts = payload.page.counts ?? null;
      state.stage = payload.page.stage ?? null;
      state.centers = payload.page.centers ?? null;
    },
    pageAppended(state, { payload }: PayloadAction<CustomerListResponse>) {
      const seen = new Set(state.items.map(i => i.id));
      state.items.push(...payload.items.filter(i => !seen.has(i.id)));
      state.total = payload.total;
      state.nextCursor = payload.nextCursor;
      if (payload.counts) state.counts = payload.counts;
    },
  },
  extraReducers: builder => {
    builder.addCase(sessionCleared, () => initialState);
  },
});

export const customersActions = customersSlice.actions;
export default customersSlice.reducer;
