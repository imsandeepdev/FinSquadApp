/** Payout · the co-applicant’s consent, Aadhaar and credit report (41 to 46). */
import { ENDPOINTS } from '../../Config';
import { AadhaarOtpResponse } from '../../TypeRequest/onboarding';
import { CoApplicantAadhaarBody, CoApplicantConsentBody, CoApplicantView, Language, OtpSent } from '../../TypeRequest/payout';
import { apiRequest } from '../common/apiRequest';
import { CoApplicantAnswer, post } from './common';

export const coApplicantApi = {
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
};
