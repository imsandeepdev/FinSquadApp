/** Onboarding · live photo (11). */
import { ENDPOINTS, UPLOAD_TIMEOUT_MS } from '../../Config';
import { CustomerFile, LivePhotoBody } from '../../TypeRequest/onboarding';
import { apiRequest, fileForm } from '../common/apiRequest';

export const livePhotoApi = {
  /** 11. multipart: file, latitude?, longitude?. */
  livePhoto: (id: number, { file, latitude, longitude }: LivePhotoBody) =>
    apiRequest<CustomerFile>({
      url: ENDPOINTS.LIVE_PHOTO(id),
      method: 'POST',
      body: fileForm(file, { latitude, longitude }),
      timeoutMs: UPLOAD_TIMEOUT_MS,
    }),
};
