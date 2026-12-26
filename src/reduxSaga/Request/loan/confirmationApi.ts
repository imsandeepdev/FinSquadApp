/** Loan · loan confirmation (36 to 39). */
import { ENDPOINTS } from '../../Config';
import { CustomerFile } from '../../TypeRequest/onboarding';
import { ConfirmationOtpResponse, ConfirmationView, ConfirmBody, ConfirmResponse, DeclineBody } from '../../TypeRequest/loan';
import { apiRequest } from '../common/apiRequest';

export const confirmationApi = {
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
