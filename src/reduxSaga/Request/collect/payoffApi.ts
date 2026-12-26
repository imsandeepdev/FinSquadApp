/** Collection · pay-off (67, 68). */
import { ENDPOINTS } from '../../Config';
import { PayoffBody, PayoffQuote, PayoffResponse } from '../../TypeRequest/collect';
import { apiRequest } from '../common/apiRequest';

export const payoffApi = {
  /** 67. Today's amount only. */
  getPayoff: (loanId: number) => apiRequest<PayoffQuote>({ url: ENDPOINTS.LOAN_PAYOFF(loanId) }),
  /** 68. Like 61: the same body with the same clientRef never saves twice. */
  payoff: (loanId: number, body: PayoffBody) => apiRequest<PayoffResponse>({ url: ENDPOINTS.LOAN_PAYOFF(loanId), method: 'POST', body }),
};
