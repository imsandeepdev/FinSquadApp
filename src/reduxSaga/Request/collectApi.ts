/** Collection: 59 loans to collect from, 60 loan account, 61 payment. Cash: 64 in hand, 65 deposit. Files (62, 63, 66) open with utils/openFile. */
import { ENDPOINTS, UPLOAD_TIMEOUT_MS } from '../Config';
import { UploadFile } from '../TypeRequest';
import {
  Cash, Collections, CollectionsQuery, DepositBody, DepositResponse, LoanAccount, PaymentBody, PaymentResponse,
} from '../TypeRequest/collectTypes';
import { apiRequest, fileForm } from '.';

export const collectApi = {
  /** 59. */
  getCollections: (query: CollectionsQuery) => apiRequest<Collections>({ url: ENDPOINTS.COLLECTIONS, params: { ...query } }),

  /** 60. */
  getLoan: (loanId: number) => apiRequest<LoanAccount>({ url: ENDPOINTS.LOAN(loanId) }),

  /** 61. The same body with the same clientRef never saves twice. */
  pay: (loanId: number, body: PaymentBody) => apiRequest<PaymentResponse>({ url: ENDPOINTS.LOAN_PAYMENTS(loanId), method: 'POST', body }),

  /** 64. */
  getCash: () => apiRequest<Cash>({ url: ENDPOINTS.CASH }),

  /** 65. Sent again without the photo, a deposit that was saved comes back. */
  deposit: ({ denominations, ...rest }: DepositBody, file?: UploadFile) =>
    apiRequest<DepositResponse>({
      url: ENDPOINTS.DEPOSITS,
      method: 'POST',
      body: fileForm(file, { ...rest, denominations: JSON.stringify(denominations) }),
      timeoutMs: UPLOAD_TIMEOUT_MS,
    }),
};
