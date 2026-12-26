/** Auth API calls: 1 login, password change, 2 profile, logout, 79 to 86 registration and forgotten password. */
import { ENDPOINTS } from '../../Config';
import {
  ChangePasswordBody, DeviceFields, LoginBody, LoginResponse, MeResponse, PasswordChanged, PushTokenBody, RegisterFinish, RegisterOtpSent,
  RegisterStart, RegisterStatus,
} from '../../TypeRequest/auth/authTypes';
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

  // The calls below carry no login token: the registerToken (or the login's changeToken) where one is given.

  /** 79. The staff ID and the branch ID must belong together. */
  registerStart: (body: { staffId: string; branchId: string } & DeviceFields) =>
    apiRequest<RegisterStart>({ url: ENDPOINTS.REGISTER_START, method: 'POST', body, auth: false }),
  /** 84. Only on the approved phone. */
  forgotStart: (body: { staffId: string; deviceId: string }) =>
    apiRequest<RegisterStart>({ url: ENDPOINTS.FORGOT_START, method: 'POST', body, auth: false }),
  /** 80 / 85. */
  registerOtp: (password: string, registerToken: string, forgot?: boolean) =>
    apiRequest<RegisterOtpSent>({ url: forgot ? ENDPOINTS.FORGOT_OTP : ENDPOINTS.REGISTER_OTP, method: 'POST', body: { password }, token: registerToken }),
  /** 81: the phone goes to the Branch Manager. */
  register: (body: { otp: string; password: string } & Omit<DeviceFields, 'deviceId'>, registerToken: string) =>
    apiRequest<RegisterFinish>({ url: ENDPOINTS.REGISTER, method: 'POST', body, token: registerToken }),
  /** 86: the OTP sets the new password. */
  forgotPassword: (body: { otp: string; password: string }, registerToken: string) =>
    apiRequest<RegisterFinish>({ url: ENDPOINTS.FORGOT, method: 'POST', body, token: registerToken }),
  /** 82. Has the Branch Manager decided? */
  registerStatus: (body: { staffId: string; deviceId: string }) =>
    apiRequest<RegisterStatus>({ url: ENDPOINTS.REGISTER_STATUS, method: 'POST', body, auth: false }),
  /** 83. The other phone is logged out now; then register this one (79). */
  deviceChange: (changeToken: string) =>
    apiRequest<{ registerAgain: boolean }>({ url: ENDPOINTS.DEVICE_CHANGE, method: 'POST', token: changeToken }),
};
