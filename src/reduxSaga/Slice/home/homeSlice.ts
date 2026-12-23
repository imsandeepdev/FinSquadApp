import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import { StatusMap } from '../../TypeRequest/common/apiTypes';
import { Center } from '../../TypeRequest/center/centerTypes';
import { Collections } from '../../TypeRequest/collect';
import { ApplicationCounts, CustomerListItem } from '../../TypeRequest/customers/customersTypes';
import { PayoutList } from '../../TypeRequest/payout';
import { apiAction, statusReducers } from '../common/apiStatus';
import { sessionCleared } from '../auth/authSlice';

export const homeRequests = {
  /** Everything Home shows, in one go: customers (both tabs), centers (22), collections (59) and payouts (58). */
  fetchHome: apiAction<void, void>('home/fetchHome'),
};

export type HomeApiKey = keyof typeof homeRequests;

/** Own copies: the lists of the Customers, Centers, Collect and Payouts screens keep their own filter and page. Null = not known yet. */
export interface HomeParts {
  /** The newest 50 customers; `more` when the officer has others. */
  customers: { items: CustomerListItem[]; total: number; more: boolean } | null;
  /** Applications by status, over all customers. */
  applications: ApplicationCounts | null;
  centers: Center[] | null;
  /** 59 with view=all: the loans (at most 300) with the totals over every loan. */
  collections: Collections | null;
  /** 58 pending. */
  payouts: PayoutList | null;
}

export interface HomeState extends HomeParts {
  /** When all parts were last read (ms). */
  loadedAt: number | null;
  status: StatusMap<HomeApiKey>;
}

const initialState: HomeState = { customers: null, applications: null, centers: null, collections: null, payouts: null, loadedAt: null, status: {} };

const homeSlice = createSlice({
  name: 'home',
  initialState,
  reducers: {
    ...statusReducers<HomeApiKey>(),
    partLoaded(state, { payload }: PayloadAction<Partial<HomeParts>>) {
      Object.assign(state, payload);
    },
    allLoaded(state, { payload }: PayloadAction<number>) {
      state.loadedAt = payload;
    },
  },
  extraReducers: builder => {
    builder.addCase(sessionCleared, () => initialState);
  },
});

export const homeActions = homeSlice.actions;
export default homeSlice.reducer;
