/** Village center: villages (21), centers (22 to 25), the customer's center (26). */
import { ENDPOINTS } from '../../Config';
import { Center, CenterBody, CenterQuery, ListResponse, Village } from '../../TypeRequest/center/centerTypes';
import { CustomerFile } from '../../TypeRequest/onboarding';
import { apiRequest } from '../common/apiRequest';
import { orReadAgain, repeatSafe } from '../common/repeatSafe';

export const centerApi = {
  /** 21. Villages the officer's branch serves (new center form). */
  getVillages: () => apiRequest<ListResponse<Village>>({ url: ENDPOINTS.VILLAGES }),

  /** 22. Own centers (managers: the branch). */
  getCenters: (query?: CenterQuery) =>
    apiRequest<ListResponse<Center>>({ url: ENDPOINTS.CENTERS, params: { q: query?.q, status: query?.status } }),

  /** 23. The creator becomes its officer. */
  createCenter: (body: CenterBody) =>
    repeatSafe('newCenter', body, headers => apiRequest<Center>({ url: ENDPOINTS.CENTERS, method: 'POST', body, headers }))
      .then(res => orReadAgain(res, centerId => apiRequest<Center>({ url: ENDPOINTS.CENTER(centerId) }))),

  /** 24. One center, its groups and the next meeting. */
  getCenter: (centerId: number) => apiRequest<Center>({ url: ENDPOINTS.CENTER(centerId) }),

  /** 25. Its officer only; the frequency is fixed once a group passed its GRT (CENTER_IN_USE). */
  updateCenter: (centerId: number, body: CenterBody) =>
    apiRequest<Center>({ url: ENDPOINTS.CENTER(centerId), method: 'PUT', body }),

  /** 26. Put the customer's loan in a center; FREQUENCY_MISMATCH when the loan's frequency differs. */
  assignCenter: (id: number, centerId: number) =>
    apiRequest<CustomerFile>({ url: ENDPOINTS.CUSTOMER_CENTER(id), method: 'PUT', body: { centerId } }),
};
