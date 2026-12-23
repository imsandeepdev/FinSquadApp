/** Auth API calls: 1 login, password change, 2 profile, logout. */
import { ENDPOINTS } from '../../Config';
import { ChangePasswordBody, LoginBody, LoginResponse, MeResponse, PasswordChanged, PushTokenBody } from '../../TypeRequest/auth/authTypes';
import { apiRequest } from '../common/apiRequest';

export const authApi = {
  /** 1. No token. */
  login: (body: LoginBody) => apiRequest<LoginResponse>({ url: ENDPOINTS.LOGIN, method: 'POST', body, auth: false }),

  /** First login: sent with the changeToken and answers like login. From More: the login token, answers { changed }. */
  changePassword: (body: ChangePasswordBody, changeToken?: string) =>
    apiRequest<LoginResponse | PasswordChanged>({ url: ENDPOINTS.CHANGE_PASSWORD, method: 'POST', body, token: changeToken }),

  /** 2. App reopened with a saved token. */
  me: () => apiRequest<MeResponse>({ url: ENDPOINTS.ME }),

  /** The phone got a new notification token: kept on this login's session. */
  pushToken: (body: PushTokenBody) => apiRequest<{ updated: boolean }>({ url: ENDPOINTS.PUSH_TOKEN, method: 'PUT', body }),

  logout: () => apiRequest<unknown>({ url: ENDPOINTS.LOGOUT, method: 'POST' }),
};
