/** Onboarding · new customer, the customer file, fixing it (5, customer file, PATCH). */
import { ENDPOINTS } from '../../Config';
import { CreateCustomerBody, CreateCustomerResponse, CustomerFile, UpdateCustomerBody } from '../../TypeRequest/onboarding';
import { apiRequest } from '../common/apiRequest';
import { repeatSafe, wasRepeated } from '../common/repeatSafe';

export const customerApi = {
  /** 5. Save on NEW_CUSTOMER. */
  createCustomer: (body: CreateCustomerBody) =>
    // Sent again after a lost answer it must not become a second customer: the same form carries the same key.
    repeatSafe('newCustomer', body, headers => apiRequest<CreateCustomerResponse>({ url: ENDPOINTS.CUSTOMERS, method: 'POST', body, headers })).then(
      async (res): Promise<CreateCustomerResponse> =>
        wasRepeated(res) ? { ...(await apiRequest<CustomerFile>({ url: ENDPOINTS.CUSTOMER(res.id) })), resumed: !!res.resumed } : res,
    ),
  /** The whole customer file: where to resume. */
  getCustomer: (id: number) => apiRequest<CustomerFile>({ url: ENDPOINTS.CUSTOMER(id) }),
  /** Fix the NEW_CUSTOMER form (pen icon). Answers the customer file. */
  updateCustomer: (id: number, body: UpdateCustomerBody) =>
    apiRequest<CustomerFile | null>({ url: ENDPOINTS.CUSTOMER(id), method: 'PATCH', body }),
};
