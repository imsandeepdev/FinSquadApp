/** Onboarding · Voter ID, PAN and documents (14, 15, view / delete). */
import { ENDPOINTS, UPLOAD_TIMEOUT_MS } from '../../Config';
import { CustomerFile, DocumentType, DocumentUploadArgs, KycIdsBody, KycIdsResponse } from '../../TypeRequest/onboarding';
import { apiRequest, fileForm } from '../common/apiRequest';

export const kycApi = {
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
};
