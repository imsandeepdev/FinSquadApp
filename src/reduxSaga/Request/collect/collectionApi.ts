/** Collection · loans to collect from, loan account, payment (59 to 61). */
import { ENDPOINTS } from '../../Config';
import { Collections, CollectionsQuery, LoanAccount, PaymentBody, PaymentResponse } from '../../TypeRequest/collect';
import { apiRequest } from '../common/apiRequest';

export const collectionApi = {
  /** 59. */
  getCollections: (query: CollectionsQuery) => apiRequest<Collections>({ url: ENDPOINTS.COLLECTIONS, params: { ...query } }),
  /** 60. */
  getLoan: (loanId: number) => apiRequest<LoanAccount>({ url: ENDPOINTS.LOAN(loanId) }),
  /** 61. The same body with the same clientRef never saves twice. */
  pay: (loanId: number, body: PaymentBody) => apiRequest<PaymentResponse>({ url: ENDPOINTS.LOAN_PAYMENTS(loanId), method: 'POST', body }),
};
