/** Onboarding · personal details and address (12, 13). */
import { ENDPOINTS } from '../../Config';
import { AddressBody, CustomerFile, PersonalBody } from '../../TypeRequest/onboarding';
import { apiRequest } from '../common/apiRequest';

export const profileApi = {
  /** 12. */
  savePersonal: (id: number, body: PersonalBody) =>
    apiRequest<CustomerFile>({ url: ENDPOINTS.PERSONAL(id), method: 'PUT', body }),
  /** 13. */
  saveAddress: (id: number, body: AddressBody) =>
    apiRequest<CustomerFile>({ url: ENDPOINTS.ADDRESS(id), method: 'PUT', body }),
};
