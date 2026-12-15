/** Auth: login (1), profile (2), password change, logout. */

/** What the Login screen sends; the saga adds the device fields. */
export interface LoginCredentials {
  mobile: string;
  password: string;
}

export interface DeviceFields {
  /** Stable phone id, same until the app is reinstalled. */
  deviceId: string;
  deviceName: string;
  platform: 'android' | 'ios';
  appVersion: string;
}

export type LoginBody = LoginCredentials & DeviceFields;

export interface AgentProduct {
  code: string;
  name: string;
}

export interface AgentUser {
  id: number;
  name: string;
  empCode: string;
  /** Display label, e.g. "Field Officer". */
  role: string;
  branch: string;
  branchCode: string;
  phoneModel: string;
  appVersion: string;
  lastLoginAt: string;
  product: AgentProduct | null;
  permissions: string[];
}

export interface LoginSuccess {
  token: string;
  user: AgentUser;
}

/** New agent's first login: no token, a short-lived changeToken for the password change. */
export interface PasswordChangeRequired {
  passwordChangeRequired: true;
  changeToken: string;
}

export type LoginResponse = LoginSuccess | PasswordChangeRequired;

export interface ChangePasswordBody {
  oldPassword: string;
  newPassword: string;
}

export interface MeResponse {
  user: AgentUser;
}

export type LoginErrorCode = 'INVALID_CREDENTIALS' | 'AGENTS_ONLY' | 'KYC_PENDING' | 'KYC_REJECTED' | 'RATE_LIMITED';
