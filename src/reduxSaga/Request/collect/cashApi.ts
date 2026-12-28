/** Collection · cash in hand and deposits (64, 65). */
import { ENDPOINTS, UPLOAD_TIMEOUT_MS } from '../../Config';
import { UploadFile } from '../../TypeRequest/common/apiTypes';
import { Cash, DepositBody, DepositResponse, OwnReceipts, ReceiptsQuery } from '../../TypeRequest/collect';
import { apiRequest, fileForm } from '../common/apiRequest';

export const cashApi = {
  /** 64. */
  getCash: () => apiRequest<Cash>({ url: ENDPOINTS.CASH }),
  /** 87. */
  getReceipts: (query: ReceiptsQuery = {}) => apiRequest<OwnReceipts>({ url: ENDPOINTS.RECEIPTS, params: { ...query } }),
  /** 65. Sent again without the photo, a deposit that was saved comes back. */
  deposit: ({ denominations, ...rest }: DepositBody, file?: UploadFile) =>
    apiRequest<DepositResponse>({
      url: ENDPOINTS.DEPOSITS,
      method: 'POST',
      body: fileForm(file, { ...rest, ...(denominations ? { denominations: JSON.stringify(denominations) } : {}) }),
      timeoutMs: UPLOAD_TIMEOUT_MS,
    }),
};
