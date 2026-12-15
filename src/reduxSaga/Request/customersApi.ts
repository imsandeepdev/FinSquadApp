/** Customer list API call (CUSTOMERS screen, both tabs). */
import { ENDPOINTS } from '../Config';
import { CustomerListQuery, CustomerListResponse } from '../TypeRequest/customersTypes';
import { apiRequest } from '.';

export const customersApi = {
  list: (query: CustomerListQuery = {}) =>
    apiRequest<CustomerListResponse>({
      url: ENDPOINTS.CUSTOMERS,
      // Server allows at most 50 per page.
      params: { ...query, limit: query.limit === undefined ? undefined : Math.min(query.limit, 50) },
    }),
};
