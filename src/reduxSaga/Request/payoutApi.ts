/** After credit's approval: 40 customer's loans, 41 to 46 co-applicant, 47 to 57 payout papers, 58 payouts. */
import { ENDPOINTS, UPLOAD_TIMEOUT_MS } from '../Config';
import { UploadFile } from '../TypeRequest';
import { AadhaarOtpResponse } from '../TypeRequest/onboardingTypes';
import {
  BankAccountBody,
  BankAccountResponse,
  CenterDeclaration,
  CoApplicant,
  CoApplicantAadhaarBody,
  CoApplicantConsentBody,
  CoApplicantView,
  CustomerLoans,
  DeclarationBody,
  Language,
  MandateBody,
  OtpSent,
  PayoutList,
  PayoutPapers,
  PayoutQuery,
  RepaymentModeCode,
} from '../TypeRequest/payoutTypes';
import { apiRequest, fileForm } from '.';

type CoApplicantAnswer = { coApplicant: CoApplicant };
interface Spot {
  latitude?: number;
  longitude?: number;
  isMockLocation?: boolean;
}

const post = <T>(url: string, body?: unknown) => apiRequest<T>({ url, method: 'POST', body });

export const payoutApi = {
  /** 40. */
  getLoans: (id: number) => apiRequest<CustomerLoans>({ url: ENDPOINTS.CUSTOMER_LOANS(id) }),

  /** 41. */
  getCoApplicant: (id: number) => apiRequest<CoApplicantView>({ url: ENDPOINTS.CO_APPLICANT(id) }),
  /** 42. */
  sendCoApplicantOtp: (id: number, language: Language) => post<OtpSent>(ENDPOINTS.CO_APPLICANT_OTP_SEND(id), { language }),
  /** 43. */
  verifyCoApplicantOtp: (id: number, body: CoApplicantConsentBody) => post<CoApplicantAnswer>(ENDPOINTS.CO_APPLICANT_OTP_VERIFY(id), body),
  /** 44. The number is sent once and never stored. */
  sendCoApplicantAadhaar: (id: number, body: CoApplicantAadhaarBody) => post<AadhaarOtpResponse>(ENDPOINTS.CO_APPLICANT_AADHAAR_OTP(id), body),
  /** 45. */
  verifyCoApplicantAadhaar: (id: number, verificationId: number, otp: string) =>
    post<CoApplicantAnswer>(ENDPOINTS.CO_APPLICANT_AADHAAR_VERIFY(id), { verificationId, otp }),
  /** 46. */
  coApplicantCreditCheck: (id: number) => post<CoApplicantAnswer>(ENDPOINTS.CO_APPLICANT_CREDIT_CHECK(id)),

  /** 47. 48 to 55 answer the same checklist. */
  getPapers: (id: number) => apiRequest<PayoutPapers>({ url: ENDPOINTS.PRE_DISBURSEMENT(id) }),
  /** 48. Checked with ₹1; 200 also when it failed. */
  addBankAccount: (id: number, body: BankAccountBody) => post<BankAccountResponse>(ENDPOINTS.BANK_ACCOUNTS(id), body),
  /** 49. */
  setRepaymentMode: (id: number, mode: RepaymentModeCode) =>
    apiRequest<PayoutPapers>({ url: ENDPOINTS.REPAYMENT_MODE(id), method: 'PUT', body: { mode } }),
  /** 50. */
  sendAgreement: (id: number) => post<PayoutPapers>(ENDPOINTS.AGREEMENT(id)),
  /** 51. */
  resendAgreement: (id: number) => post<PayoutPapers>(ENDPOINTS.AGREEMENT_RESEND(id)),
  /** 52. */
  startMandate: (id: number, body: MandateBody) => post<PayoutPapers>(ENDPOINTS.MANDATE(id), body),
  /** 53. */
  resendMandate: (id: number) => post<PayoutPapers>(ENDPOINTS.MANDATE_RESEND(id)),
  /** 54. Asks the eSign and Autopay services what happened since. */
  refreshPapers: (id: number) => post<PayoutPapers>(ENDPOINTS.PRE_DISBURSEMENT_REFRESH(id)),
  /** 55. */
  sendConditionPhoto: (id: number, conditionId: number, file: UploadFile, spot: Spot) =>
    apiRequest<PayoutPapers>({
      url: ENDPOINTS.CONDITION_EVIDENCE(id, conditionId),
      method: 'POST',
      body: fileForm(file, { ...spot }),
      timeoutMs: UPLOAD_TIMEOUT_MS,
    }),

  /** 56. */
  getDeclaration: (centerId: number) => apiRequest<CenterDeclaration>({ url: ENDPOINTS.CENTER_DECLARATION(centerId) }),
  /** 57. */
  signDeclaration: (centerId: number, body: DeclarationBody & Spot) => post<CenterDeclaration>(ENDPOINTS.CENTER_DECLARATION(centerId), body),

  /** 58. */
  getPayouts: (query: PayoutQuery) => apiRequest<PayoutList>({ url: ENDPOINTS.PAYOUTS, params: { ...query } }),
};
