/** Onboarding · personal details and address (12, 13). */
import { ENDPOINTS } from '../../Config';
import { AddressBody, CustomerFile, PersonalBody } from '../../TypeRequest/onboarding';
import { apiRequest } from '../common/apiRequest';
import { baseVersion, orReadAgain, repeatSafe } from '../common/repeatSafe';
import { customerApi } from './customerApi';

export const profileApi = {
  /** 12. */
  savePersonal: (id: number, body: PersonalBody) =>
    repeatSafe(`personal.${id}`, body, headers => apiRequest<CustomerFile>({ url: ENDPOINTS.PERSONAL(id), method: 'PUT', body, headers }), baseVersion(id, 'personal'))
      .then(res => orReadAgain(res, customerApi.getCustomer)),
  /** 13. */
  saveAddress: (id: number, body: AddressBody) =>
    repeatSafe(`address.${id}`, body, headers => apiRequest<CustomerFile>({ url: ENDPOINTS.ADDRESS(id), method: 'PUT', body, headers }), baseVersion(id, 'address'))
      .then(res => orReadAgain(res, customerApi.getCustomer)),
};
