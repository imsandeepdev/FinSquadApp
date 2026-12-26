/** Payout · where each payout stands (58). */
import { ENDPOINTS } from '../../Config';
import { PayoutList, PayoutQuery } from '../../TypeRequest/payout';
import { apiRequest } from '../common/apiRequest';

export const payoutsApi = {
  /** 58. */
  getPayouts: (query: PayoutQuery) => apiRequest<PayoutList>({ url: ENDPOINTS.PAYOUTS, params: { ...query } }),
};
