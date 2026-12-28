/** Onboarding · Aadhaar: of a new customer before there is one (89, 90), and of an open customer (9, 10). */
import { ENDPOINTS } from '../../Config';
import { AadhaarCard, AadhaarOtpBody, AadhaarOtpResponse, AadhaarVerifyBody, CustomerFile } from '../../TypeRequest/onboarding';
import { apiRequest } from '../common/apiRequest';

export const aadhaarApi = {
  /** 89. The full number goes to UIDAI once and is never kept. */
  newAadhaarOtp: (body: AadhaarOtpBody) => apiRequest<AadhaarOtpResponse>({ url: ENDPOINTS.NEW_AADHAAR_OTP, method: 'POST', body }),
  /** 90. Sent again after a lost answer it gives the same card. */
  newAadhaarVerify: (body: AadhaarVerifyBody) => apiRequest<AadhaarCard>({ url: ENDPOINTS.NEW_AADHAAR_VERIFY, method: 'POST', body }),
  /** 9. Send the Aadhaar OTP. */
  aadhaarOtp: (id: number, body: AadhaarOtpBody) =>
    apiRequest<AadhaarOtpResponse>({ url: ENDPOINTS.AADHAAR_OTP(id), method: 'POST', body }),
  /** 10. Verify the Aadhaar OTP. */
  aadhaarVerify: (id: number, body: AadhaarVerifyBody) =>
    apiRequest<CustomerFile>({ url: ENDPOINTS.AADHAAR_VERIFY(id), method: 'POST', body }),
};
