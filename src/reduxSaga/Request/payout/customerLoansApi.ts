/** Payout · the customer’s loans (40). */
import { ENDPOINTS } from '../../Config';
import { CustomerLoans } from '../../TypeRequest/payout';
import { apiRequest } from '../common/apiRequest';

export const customerLoansApi = {
  /** 40. */
  getLoans: (id: number) => apiRequest<CustomerLoans>({ url: ENDPOINTS.CUSTOMER_LOANS(id) }),
};
