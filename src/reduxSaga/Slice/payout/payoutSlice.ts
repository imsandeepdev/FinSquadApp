import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import { StatusMap } from '../../TypeRequest/common/apiTypes';
import {
  BankAccountBody,
  BankAccountResponse,
  CenterDeclaration,
  ConditionEvidenceArgs,
  CustomerLoans,
  DeclarationBody,
  MandateBody,
  PayoutList,
  PayoutPapers,
  PayoutQuery,
  RepaymentModeCode,
} from '../../TypeRequest/payout';
import { apiAction, statusReducers } from '../common/apiStatus';
import { sessionCleared } from '../auth/authSlice';

/**
 * Between credit's approval and the payout. `customerId` opens with fetchPapers (a payout can be opened from the
 * payouts list, without the customer's file); the other calls work on that customer.
 */
export const payoutRequests = {
  /** 40. */
  fetchLoans: apiAction<number, CustomerLoans>('payout/fetchLoans'),
  /** 47. Opens the checklist of this customer. */
  fetchPapers: apiAction<number, PayoutPapers>('payout/fetchPapers'),
  /** 48. */
  addBankAccount: apiAction<BankAccountBody, BankAccountResponse>('payout/addBankAccount'),
  /** 49. */
  setRepaymentMode: apiAction<RepaymentModeCode, PayoutPapers>('payout/setRepaymentMode'),
  /** 50. */
  sendAgreement: apiAction<void, PayoutPapers>('payout/sendAgreement'),
  /** 51. */
  resendAgreement: apiAction<void, PayoutPapers>('payout/resendAgreement'),
  /** 52. */
  startMandate: apiAction<MandateBody, PayoutPapers>('payout/startMandate'),
  /** 53. */
  resendMandate: apiAction<void, PayoutPapers>('payout/resendMandate'),
  /** 54. The Refresh button. */
  refreshPapers: apiAction<void, PayoutPapers>('payout/refreshPapers'),
  /** 55. */
  sendConditionPhoto: apiAction<ConditionEvidenceArgs, PayoutPapers>('payout/sendConditionPhoto'),
  /** 56. */
  fetchDeclaration: apiAction<number, CenterDeclaration>('payout/fetchDeclaration'),
  /** 57. */
  signDeclaration: apiAction<DeclarationBody & { centerId: number }, CenterDeclaration>('payout/signDeclaration'),
  /** 58. */
  fetchPayouts: apiAction<PayoutQuery, PayoutList>('payout/fetchPayouts'),
};

export type PayoutApiKey = keyof typeof payoutRequests;

export interface PayoutState {
  customerId: number | null;
  papers: PayoutPapers | null;
  loans: CustomerLoans | null;
  declaration: CenterDeclaration | null;
  payouts: PayoutList | null;
  status: StatusMap<PayoutApiKey>;
}

const initialState: PayoutState = {
  customerId: null, papers: null, loans: null, declaration: null, payouts: null, status: {},
};

const payoutSlice = createSlice({
  name: 'payout',
  initialState,
  reducers: {
    ...statusReducers<PayoutApiKey>(),
    /** Another customer: nothing of the last one may stay on screen. */
    customerOpened(state, { payload }: PayloadAction<number>) {
      if (state.customerId === payload) return;
      Object.assign(state, { customerId: payload, papers: null });
    },
    papersLoaded(state, { payload }: PayloadAction<PayoutPapers>) {
      if (payload.customerId === state.customerId) state.papers = payload;
    },
    loansLoaded(state, { payload }: PayloadAction<CustomerLoans>) {
      state.loans = payload;
    },
    declarationLoaded(state, { payload }: PayloadAction<CenterDeclaration>) {
      state.declaration = payload;
    },
    payoutsLoaded(state, { payload }: PayloadAction<PayoutList>) {
      state.payouts = payload;
    },
  },
  extraReducers: builder => {
    builder.addCase(sessionCleared, () => initialState);
  },
});

export const payoutActions = payoutSlice.actions;
export default payoutSlice.reducer;
