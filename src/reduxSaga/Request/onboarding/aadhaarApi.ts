/** Onboarding · Aadhaar KYC (9, 10). */
import { ENDPOINTS } from '../../Config';
import { AadhaarOtpBody, AadhaarOtpResponse, AadhaarVerifyBody, CustomerFile } from '../../TypeRequest/onboarding';
import { apiRequest } from '../common/apiRequest';

export const aadhaarApi = {
  /** 9. Send the Aadhaar OTP. */
  aadhaarOtp: (id: number, body: AadhaarOtpBody) =>
    apiRequest<AadhaarOtpResponse>({ url: ENDPOINTS.AADHAAR_OTP(id), method: 'POST', body }),
  /** 10. Verify the Aadhaar OTP. */
  aadhaarVerify: (id: number, body: AadhaarVerifyBody) =>
    apiRequest<CustomerFile>({ url: ENDPOINTS.AADHAAR_VERIFY(id), method: 'POST', body }),
};
