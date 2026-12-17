/** Loan steps of one customer: income (17, 18), loan application (19, 20), loan confirmation (36 to 39). */
import { ENDPOINTS } from '../Config';
import { CustomerFile } from '../TypeRequest/onboardingTypes';
import {
  ApplicationBody,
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
} from '../TypeRequest/loanTypes';
import { apiRequest } from '.';

export const loanApi = {
  /** 17. Saved assessment, bureau figures and result; income null until the first save. */
  getIncome: (id: number) => apiRequest<IncomeView>({ url: ENDPOINTS.INCOME(id) }),

  /** 18. Every save is a new version. A refusal still saves (200, income.result.eligible false). */
  saveIncome: (id: number, body: IncomeBody) =>
    apiRequest<IncomeSaveResponse>({ url: ENDPOINTS.INCOME(id), method: 'PUT', body }),

  /** 19. Schemes with their eligible amount, the saved form and quote. */
  getApplication: (id: number) => apiRequest<ApplicationView>({ url: ENDPOINTS.APPLICATION(id) }),

  /** 20. The customer file with the priced quote and flags. */
  saveApplication: (id: number, body: ApplicationBody) =>
    apiRequest<ApplicationSaveResponse>({ url: ENDPOINTS.APPLICATION(id), method: 'PUT', body }),

  /** 36. KFS, consents and what still blocks the confirmation. */
  getConfirmation: (id: number, language: string) =>
    apiRequest<ConfirmationView>({ url: ENDPOINTS.CONFIRMATION(id), params: { language } }),

  /** 37. OTP to the borrower, bound to the KFS hash. */
  sendConfirmationOtp: (id: number, language: string) =>
    apiRequest<ConfirmationOtpResponse>({ url: ENDPOINTS.CONFIRMATION_OTP(id), method: 'POST', body: { language } }),

  /** 38. Confirm & send to credit: the application becomes Submitted. */
  confirm: (id: number, body: ConfirmBody) =>
    apiRequest<ConfirmResponse>({ url: ENDPOINTS.CONFIRMATION(id), method: 'POST', body }),

  /** 39. The customer does not want the loan: application cancelled, member leaves the group. */
  decline: (id: number, body: DeclineBody) =>
    apiRequest<CustomerFile>({ url: ENDPOINTS.CONFIRMATION_DECLINE(id), method: 'POST', body }),
};
