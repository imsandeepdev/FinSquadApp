/** Home (74). */
import { ENDPOINTS } from '../../Config';
import { HomeData } from '../../TypeRequest/home/homeTypes';
import { apiRequest } from '../common/apiRequest';

export const homeApi = {
  get: () => apiRequest<HomeData>({ url: ENDPOINTS.HOME }),
};
