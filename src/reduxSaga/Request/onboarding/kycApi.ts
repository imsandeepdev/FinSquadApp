/** Onboarding · Voter ID, PAN and documents (14, 15, view / delete). */
import { ENDPOINTS, UPLOAD_TIMEOUT_MS } from '../../Config';
import { CustomerFile, DocumentType, DocumentUploadArgs, KycIdsBody, KycIdsResponse } from '../../TypeRequest/onboarding';
import { apiRequest, fileForm } from '../common/apiRequest';
import { baseVersion, orReadAgain, repeatSafe } from '../common/repeatSafe';
import { customerApi } from './customerApi';

export const kycApi = {
  /** 14. */
  saveKycIds: (id: number, body: KycIdsBody) =>
    repeatSafe(`ids.${id}`, body, headers => apiRequest<KycIdsResponse>({ url: ENDPOINTS.KYC_IDS(id), method: 'PUT', body, headers }), baseVersion(id, 'ids'))
      .then(res => orReadAgain<KycIdsResponse>(res, async customerId => ({ ...(await customerApi.getCustomer(customerId)), panMessage: null }))),
  /** 15. One call per photo; uploading again replaces a copy nobody reviewed. latitude / longitude for a geoTagged document. */
  uploadDocument: (id: number, { type, file, latitude, longitude }: DocumentUploadArgs) =>
    // The same photo sent again is the same record; another photo of the same paper is a new one.
    repeatSafe(`document.${id}.${type}`, { uri: file?.uri, latitude, longitude }, headers =>
      apiRequest<CustomerFile>({
        url: ENDPOINTS.DOCUMENT(id, type),
        method: 'POST',
        body: fileForm(file, { latitude, longitude }),
        timeoutMs: UPLOAD_TIMEOUT_MS,
        headers,
      }),
    ).then(res => orReadAgain(res, customerApi.getCustomer)),
  /** Remove a photo nobody reviewed. Answers the customer file. */
  deleteDocument: (id: number, type: DocumentType) =>
    apiRequest<CustomerFile | null>({ url: ENDPOINTS.DOCUMENT(id, type), method: 'DELETE' }),
};
