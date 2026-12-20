/** Onboarding API calls: 5, 7 to 16, plus customer file, edit and document view / delete. */
import { ENDPOINTS, UPLOAD_TIMEOUT_MS } from '../Config';
import { UploadFile } from '../TypeRequest';
import {
  AadhaarOtpBody,
  AadhaarOtpResponse,
  AadhaarVerifyBody,
  AddressBody,
  CreateCustomerBody,
  CreditCheckResponse,
  CreateCustomerResponse,
  CustomerFile,
  DocumentType,
  DocumentUploadArgs,
  KycIdsBody,
  KycIdsResponse,
  LivePhotoBody,
  OtpSendResponse,
  OtpVerifyBody,
  PersonalBody,
  UpdateCustomerBody,
} from '../TypeRequest/onboardingTypes';
import { apiRequest } from '.';

const fileForm = (file: UploadFile, extra: Record<string, number | undefined> = {}) => {
  const form = new FormData();
  // React Native's FormData takes { uri, name, type } for a file part.
  form.append('file', file as unknown as Blob);
  Object.entries(extra).forEach(([k, v]) => v !== undefined && form.append(k, String(v)));
  return form;
};

export const onboardingApi = {
  /** 5. Save on NEW_CUSTOMER. */
  createCustomer: (body: CreateCustomerBody) =>
    apiRequest<CreateCustomerResponse>({ url: ENDPOINTS.CUSTOMERS, method: 'POST', body }),

  /** The whole customer file: where to resume. */
  getCustomer: (id: number) => apiRequest<CustomerFile>({ url: ENDPOINTS.CUSTOMER(id) }),

  /** Fix the NEW_CUSTOMER form (pen icon). Answers the customer file. */
  updateCustomer: (id: number, body: UpdateCustomerBody) =>
    apiRequest<CustomerFile | null>({ url: ENDPOINTS.CUSTOMER(id), method: 'PATCH', body }),

  /** 7. Send / resend the mobile OTP. No body. */
  sendOtp: (id: number) => apiRequest<OtpSendResponse>({ url: ENDPOINTS.OTP_SEND(id), method: 'POST' }),

  /** 8. Verify the OTP with the 4 consents. */
  verifyOtp: (id: number, body: OtpVerifyBody) =>
    apiRequest<CustomerFile>({ url: ENDPOINTS.OTP_VERIFY(id), method: 'POST', body }),

  /** 9. Send the Aadhaar OTP. */
  aadhaarOtp: (id: number, body: AadhaarOtpBody) =>
    apiRequest<AadhaarOtpResponse>({ url: ENDPOINTS.AADHAAR_OTP(id), method: 'POST', body }),

  /** 10. Verify the Aadhaar OTP. */
  aadhaarVerify: (id: number, body: AadhaarVerifyBody) =>
    apiRequest<CustomerFile>({ url: ENDPOINTS.AADHAAR_VERIFY(id), method: 'POST', body }),

  /** 11. multipart: file, latitude?, longitude?. */
  livePhoto: (id: number, { file, latitude, longitude }: LivePhotoBody) =>
    apiRequest<CustomerFile>({
      url: ENDPOINTS.LIVE_PHOTO(id),
      method: 'POST',
      body: fileForm(file, { latitude, longitude }),
      timeoutMs: UPLOAD_TIMEOUT_MS,
    }),

  /** 12. */
  savePersonal: (id: number, body: PersonalBody) =>
    apiRequest<CustomerFile>({ url: ENDPOINTS.PERSONAL(id), method: 'PUT', body }),

  /** 13. */
  saveAddress: (id: number, body: AddressBody) =>
    apiRequest<CustomerFile>({ url: ENDPOINTS.ADDRESS(id), method: 'PUT', body }),

  /** 14. */
  saveKycIds: (id: number, body: KycIdsBody) =>
    apiRequest<KycIdsResponse>({ url: ENDPOINTS.KYC_IDS(id), method: 'PUT', body }),

  /** 15. One call per photo; uploading again replaces a copy nobody reviewed. latitude / longitude for a geoTagged document. */
  uploadDocument: (id: number, { type, file, latitude, longitude }: DocumentUploadArgs) =>
    apiRequest<CustomerFile>({
      url: ENDPOINTS.DOCUMENT(id, type),
      method: 'POST',
      body: fileForm(file, { latitude, longitude }),
      timeoutMs: UPLOAD_TIMEOUT_MS,
    }),

  /** Remove a photo nobody reviewed. Answers the customer file. */
  deleteDocument: (id: number, type: DocumentType) =>
    apiRequest<CustomerFile | null>({ url: ENDPOINTS.DOCUMENT(id, type), method: 'DELETE' }),

  /** 16. No body. */
  creditCheck: (id: number) =>
    apiRequest<CreditCheckResponse>({ url: ENDPOINTS.CREDIT_CHECK(id), method: 'POST' }),
};
