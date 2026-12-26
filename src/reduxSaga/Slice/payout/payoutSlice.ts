import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import { StatusMap } from '../../TypeRequest/common/apiTypes';
import { AadhaarOtpResponse } from '../../TypeRequest/onboarding';
import {
  BankAccountBody,
  BankAccountResponse,
  CenterDeclaration,
  CoApplicant,
  CoApplicantAadhaarBody,
  CoApplicantConsentBody,
  CoApplicantView,
  ConditionEvidenceArgs,
  CustomerLoans,
  DeclarationBody,
  Language,
  MandateBody,
  OtpSent,
  PayoutList,
  PayoutPapers,
  PayoutQuery,
  RepaymentModeCode,
} from '../../TypeRequest/payout';
import { apiAction, statusReducers } from '../common/apiStatus';
import { sessionCleared } from '../auth/authSlice';

/**
 * Between credit's approval and the payout. `customerId` opens with fetchPapers / fetchCoApplicant (a payout can be opened from the
 * payouts list, without the customer's file); the other calls work on that customer.
 */
export const payoutRequests = {
  /** 40. */
  fetchLoans: apiAction<number, CustomerLoans>('payout/fetchLoans'),
  /** 41. Opens the co-applicant of this customer. */
  fetchCoApplicant: apiAction<number, CoApplicantView>('payout/fetchCoApplicant'),
  /** 42. */
  sendCoApplicantOtp: apiAction<Language, OtpSent>('payout/sendCoApplicantOtp'),
  /** 43. */
  verifyCoApplicantOtp: apiAction<CoApplicantConsentBody, CoApplicant>('payout/verifyCoApplicantOtp'),
  /** 44. */
  sendCoApplicantAadhaar: apiAction<CoApplicantAadhaarBody, AadhaarOtpResponse>('payout/sendCoApplicantAadhaar'),
  /** 45: the OTP only. */
  verifyCoApplicantAadhaar: apiAction<string, CoApplicant>('payout/verifyCoApplicantAadhaar'),
  /** 46. */
  coApplicantCreditCheck: apiAction<void, CoApplicant>('payout/coApplicantCreditCheck'),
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
  coApplicant: CoApplicantView | null;
  /** 44: needed by 45; null after a wrong person or an OTP that is gone. */
  aadhaarOtp: AadhaarOtpResponse | null;
  loans: CustomerLoans | null;
  declaration: CenterDeclaration | null;
  payouts: PayoutList | null;
  status: StatusMap<PayoutApiKey>;
}

const initialState: PayoutState = {
  customerId: null, papers: null, coApplicant: null, aadhaarOtp: null, loans: null, declaration: null, payouts: null, status: {},
};

const payoutSlice = createSlice({
  name: 'payout',
  initialState,
  reducers: {
    ...statusReducers<PayoutApiKey>(),
    /** Another customer: nothing of the last one may stay on screen. */
    customerOpened(state, { payload }: PayloadAction<number>) {
      if (state.customerId === payload) return;
      Object.assign(state, { customerId: payload, papers: null, coApplicant: null, aadhaarOtp: null });
    },
    papersLoaded(state, { payload }: PayloadAction<PayoutPapers>) {
      if (payload.customerId === state.customerId) state.papers = payload;
    },
    coApplicantLoaded(state, { payload }: PayloadAction<{ customerId: number; view: CoApplicantView }>) {
      if (payload.customerId === state.customerId) state.coApplicant = payload.view;
    },
    coApplicantSaved(state, { payload }: PayloadAction<CoApplicant>) {
      if (state.coApplicant) state.coApplicant.coApplicant = payload;
    },
    aadhaarOtpSent(state, { payload }: PayloadAction<AadhaarOtpResponse | null>) {
      state.aadhaarOtp = payload;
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
