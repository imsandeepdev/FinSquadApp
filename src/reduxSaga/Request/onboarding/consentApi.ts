/** Onboarding · mobile OTP and consents (7, 8). */
import { ENDPOINTS } from '../../Config';
import { CustomerFile, OtpSendResponse, OtpVerifyBody } from '../../TypeRequest/onboarding';
import { apiRequest } from '../common/apiRequest';

export const consentApi = {
  /** 7. Send / resend the mobile OTP; the SMS is in the language the consents are shown in. */
  sendOtp: (id: number, language: string) => apiRequest<OtpSendResponse>({ url: ENDPOINTS.OTP_SEND(id), method: 'POST', body: { language } }),
  /** 8. Verify the OTP with the 4 consents. */
  verifyOtp: (id: number, body: OtpVerifyBody) =>
    apiRequest<CustomerFile>({ url: ENDPOINTS.OTP_VERIFY(id), method: 'POST', body }),
};
