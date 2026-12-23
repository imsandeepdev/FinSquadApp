import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import { StatusMap } from '../../TypeRequest/common/apiTypes';
import {
  ApplicationBody,
  ApplicationFlag,
  ApplicationSaveResponse,
  ApplicationView,
  ConfirmationOtpResponse,
  ConfirmationView,
  ConfirmBody,
  ConfirmResponse,
  DeclineBody,
  IncomeBody,
  IncomeSaveResponse,
  IncomeView,
  LoanQuote,
} from '../../TypeRequest/loan';
import { CustomerFile } from '../../TypeRequest/onboarding';
import { apiAction, statusReducers } from '../common/apiStatus';
import { sessionCleared } from '../auth/authSlice';
import { onboardingActions } from '../onboarding/onboardingSlice';

/**
 * Stages 2, 3 and 6 of the open customer (onboarding.customerId), so screens never pass :id:
 * income (17, 18), loan application (19, 20), loan confirmation (36 to 39).
 * Saves answer the customer file, which also lands in onboarding.file (nextAction drives the next screen).
 */
export const loanRequests = {
  /** 17. INCOME_ASSESSMENT opens. */
  fetchIncome: apiAction<void, IncomeView>('loan/fetchIncome'),
  /** 18. Check eligibility / Save. */
  saveIncome: apiAction<IncomeBody, IncomeSaveResponse>('loan/saveIncome'),
  /** 19. LOAN_APPLICATION opens. */
  fetchApplication: apiAction<void, ApplicationView>('loan/fetchApplication'),
  /** 20. Save & see the instalment. */
  saveApplication: apiAction<ApplicationBody, ApplicationSaveResponse>('loan/saveApplication'),
  /** 36. LOAN_CONFIRMATION opens; optional language ("en" / "hi"), default the last one used. */
  fetchConfirmation: apiAction<string | void, ConfirmationView>('loan/fetchConfirmation'),
  /** 37. Send OTP / Resend, in the confirmation's language. */
  sendConfirmationOtp: apiAction<void, ConfirmationOtpResponse>('loan/sendConfirmationOtp'),
  /** 38. Confirm & send to credit. */
  confirmLoan: apiAction<ConfirmBody, ConfirmResponse>('loan/confirmLoan'),
  /** 39. Customer does not want the loan. */
  declineLoan: apiAction<DeclineBody, CustomerFile>('loan/declineLoan'),
};

export type LoanApiKey = keyof typeof loanRequests;

export interface LoanState {
  /** Customer the data below belongs to; another customer opening clears it. */
  customerId: number | null;
  income: IncomeView | null;
  application: ApplicationView | null;
  /** 20: the last priced quote and its warnings (UTILISATION_GAP). */
  quote: LoanQuote | null;
  flags: ApplicationFlag[];
  confirmation: ConfirmationView | null;
  /** Language of the KFS and OTP. */
  language: string;
  /** 37: masked number and resend timer. */
  confirmationOtp: ConfirmationOtpResponse | null;
  /** KFS hash the OTP was sent for: changed terms need a new OTP. */
  otpSha: string | null;
  status: StatusMap<LoanApiKey>;
}

const initialState: LoanState = {
  customerId: null,
  income: null,
  application: null,
  quote: null,
  flags: [],
  confirmation: null,
  language: 'en',
  confirmationOtp: null,
  otpSha: null,
  status: {},
};

const forCustomer = (state: LoanState, customerId: number) => {
  if (state.customerId !== customerId) Object.assign(state, initialState, { status: state.status, customerId });
};

const loanSlice = createSlice({
  name: 'loan',
  initialState,
  reducers: {
    ...statusReducers<LoanApiKey>(),
    incomeLoaded(state, { payload }: PayloadAction<IncomeView>) {
      forCustomer(state, payload.customerId);
      state.income = payload;
    },
    /** 18 saved: keep the new version in the income view. */
    incomeSaved(state, { payload }: PayloadAction<IncomeSaveResponse>) {
      forCustomer(state, payload.customer.id);
      if (state.income) state.income.income = payload.income;
      // The scheme limits depend on the income: 19 must be read again.
      state.application = null;
    },
    applicationLoaded(state, { payload }: PayloadAction<ApplicationView>) {
      forCustomer(state, payload.customerId);
      state.application = payload;
      state.quote = payload.quote;
    },
    applicationSaved(state, { payload }: PayloadAction<{ customerId: number; quote: LoanQuote | null; flags: ApplicationFlag[] }>) {
      forCustomer(state, payload.customerId);
      state.quote = payload.quote;
      state.flags = payload.flags;
      // The saved form itself is read with 19 when the screen opens again.
      if (state.application) {
        state.application.quote = payload.quote;
        state.application.problems = [];
      }
      // New terms, new KFS: the confirmation and its OTP are stale.
      state.confirmation = null;
      state.confirmationOtp = null;
      state.otpSha = null;
    },
    confirmationLoaded(state, { payload }: PayloadAction<{ view: ConfirmationView; language: string }>) {
      forCustomer(state, payload.view.customerId);
      state.confirmation = payload.view;
      state.language = payload.language;
      if (state.otpSha && payload.view.kfs?.sha256 !== state.otpSha) {
        state.confirmationOtp = null;
        state.otpSha = null;
      }
    },
    confirmationOtpSent(state, { payload }: PayloadAction<ConfirmationOtpResponse>) {
      state.confirmationOtp = payload;
      state.otpSha = state.confirmation?.kfs?.sha256 ?? null;
    },
    /** 38 / 39 done: the confirmation is closed. */
    confirmationClosed(state) {
      state.confirmation = null;
      state.confirmationOtp = null;
      state.otpSha = null;
    },
  },
  extraReducers: builder => {
    builder.addCase(sessionCleared, () => initialState);
    builder.addCase(onboardingActions.resetOnboarding, () => initialState);
    builder.addCase(onboardingActions.fileLoaded, (state, { payload }) => forCustomer(state, payload.customer.id));
  },
});

export const loanActions = loanSlice.actions;
export default loanSlice.reducer;
