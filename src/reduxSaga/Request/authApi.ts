/** Auth API calls: 1 login, password change, 2 profile, logout. */
import { ENDPOINTS } from '../Config';
import { ChangePasswordBody, LoginBody, LoginResponse, MeResponse } from '../TypeRequest/authTypes';
import { apiRequest } from '.';

export const authApi = {
  /** 1. No token. */
  login: (body: LoginBody) => apiRequest<LoginResponse>({ url: ENDPOINTS.LOGIN, method: 'POST', body, auth: false }),

  /** First login: sent with the changeToken instead of a login token. Answers like login. */
  changePassword: (body: ChangePasswordBody, changeToken: string) =>
    apiRequest<LoginResponse>({ url: ENDPOINTS.CHANGE_PASSWORD, method: 'POST', body, token: changeToken }),

  /** 2. App reopened with a saved token. */
  me: () => apiRequest<MeResponse>({ url: ENDPOINTS.ME }),

  logout: () => apiRequest<unknown>({ url: ENDPOINTS.LOGOUT, method: 'POST' }),
};
