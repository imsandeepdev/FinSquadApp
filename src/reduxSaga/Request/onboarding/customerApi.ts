/** Onboarding · new customer, the customer file, fixing it (5, customer file, PATCH). */
import { ENDPOINTS } from '../../Config';
import { CreateCustomerBody, CreateCustomerResponse, CustomerFile, UpdateCustomerBody } from '../../TypeRequest/onboarding';
import { apiRequest } from '../common/apiRequest';

export const customerApi = {
  /** 5. Save on NEW_CUSTOMER. */
  createCustomer: (body: CreateCustomerBody) =>
    apiRequest<CreateCustomerResponse>({ url: ENDPOINTS.CUSTOMERS, method: 'POST', body }),
  /** The whole customer file: where to resume. */
  getCustomer: (id: number) => apiRequest<CustomerFile>({ url: ENDPOINTS.CUSTOMER(id) }),
  /** Fix the NEW_CUSTOMER form (pen icon). Answers the customer file. */
  updateCustomer: (id: number, body: UpdateCustomerBody) =>
    apiRequest<CustomerFile | null>({ url: ENDPOINTS.CUSTOMER(id), method: 'PATCH', body }),
};
