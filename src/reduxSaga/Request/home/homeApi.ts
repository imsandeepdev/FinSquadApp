/** Home (74), notifications (77, 78). */
import { ENDPOINTS } from '../../Config';
import { HomeData, NotificationList } from '../../TypeRequest/home/homeTypes';
import { apiRequest } from '../common/apiRequest';

export const homeApi = {
  get: () => apiRequest<HomeData>({ url: ENDPOINTS.HOME }),
  notifications: () => apiRequest<NotificationList>({ url: ENDPOINTS.NOTIFICATIONS }),
  /** 78: everything up to this id is read, on every phone of the officer. */
  readNotifications: (upTo: number) => apiRequest<{ upTo: number }>({ url: ENDPOINTS.NOTIFICATIONS_READ, method: 'POST', body: { upTo } }),
};
