import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import { StatusMap } from '../../TypeRequest/common/apiTypes';
import {
  Cash, Collections, CollectionsQuery, DepositBody, DepositForm, DepositResponse, LoanAccount, PaymentBody, PaymentForm, PaymentResponse,
} from '../../TypeRequest/collect';
import { apiAction, statusReducers } from '../common/apiStatus';
import { sessionCleared } from '../auth/authSlice';

export const collectRequests = {
  /** 59. */
  fetchCollections: apiAction<CollectionsQuery, Collections>('collect/fetchCollections'),
  /** 60, with the payment of this loan that has no answer yet. */
  fetchLoan: apiAction<number, LoanAccount>('collect/fetchLoan'),
  /** 61. A new payment. */
  pay: apiAction<{ loanId: number; form: PaymentForm }, PaymentResponse>('collect/pay'),
  /** 61 again, with the body and clientRef kept on the phone. */
  checkPayment: apiAction<number, PaymentResponse>('collect/checkPayment'),
  /** "I will check the payments first": forget the kept payment and read the loan again. */
  dropPayment: apiAction<number, LoanAccount>('collect/dropPayment'),
  /** 64, with the deposit that has no answer yet. */
  fetchCash: apiAction<void, Cash>('collect/fetchCash'),
  /** 65. A new deposit. */
  deposit: apiAction<DepositForm, DepositResponse>('collect/deposit'),
  /** 65 again, with what is kept on the phone. */
  checkDeposit: apiAction<void, DepositResponse>('collect/checkDeposit'),
  dropDeposit: apiAction<void, Cash>('collect/dropDeposit'),
};

export type CollectApiKey = keyof typeof collectRequests;

export interface CollectState {
  collections: Collections | null;
  /** The loan on screen: an answer of another one that comes late is not shown. */
  loanId: number | null;
  loan: LoanAccount | null;
  /** A payment of `loan` sent without an answer: no new one may be taken before this one is settled. */
  pendingPayment: PaymentBody | null;
  cash: Cash | null;
  pendingDeposit: DepositBody | null;
  status: StatusMap<CollectApiKey>;
}

const initialState: CollectState = { collections: null, loanId: null, loan: null, pendingPayment: null, cash: null, pendingDeposit: null, status: {} };

const collectSlice = createSlice({
  name: 'collect',
  initialState,
  reducers: {
    ...statusReducers<CollectApiKey>(),
    collectionsLoaded(state, { payload }: PayloadAction<Collections>) {
      state.collections = payload;
    },
    loanLoaded(state, { payload }: PayloadAction<LoanAccount>) {
      if (payload.loanId === state.loanId) state.loan = payload;
    },
    /** Another loan opens: the last one must not show under its name. */
    loanOpened(state, { payload }: PayloadAction<number>) {
      if (state.loanId === payload) return;
      Object.assign(state, { loanId: payload, loan: null, pendingPayment: null });
    },
    paymentPending(state, { payload }: PayloadAction<{ loanId: number; body: PaymentBody | null }>) {
      if (payload.loanId === state.loanId) state.pendingPayment = payload.body;
    },
    cashLoaded(state, { payload }: PayloadAction<Cash>) {
      state.cash = payload;
    },
    depositPending(state, { payload }: PayloadAction<DepositBody | null>) {
      state.pendingDeposit = payload;
    },
  },
  extraReducers: builder => {
    // The kept payment itself stays on the phone (Config: keepPending).
    builder.addCase(sessionCleared, () => initialState);
  },
});

export const collectActions = collectSlice.actions;
export default collectSlice.reducer;
