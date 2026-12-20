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

/** A microfinance scheme assigned to the agent in the panel. */
export interface AgentScheme {
  id: number;
  code: string;
  name: string;
}

export interface AgentUser {
  id: number;
  name: string;
  email?: string;
  /** Permanent, same as empCode. */
  employeeCode?: string;
  empCode: string;
  /** Display label, e.g. "Field Officer". */
  role: string;
  branchId?: number | null;
  branchName?: string | null;
  /** Same as branchName. */
  branch: string;
  branchCode: string;
  phoneModel: string;
  appVersion: string;
  lastLoginAt: string;
  product: AgentProduct | null;
  /** Active schemes assigned to the agent; never empty for a signed-in agent. */
  products?: AgentScheme[];
  permissions: string[];
}

export interface LoginSuccess {
  token: string;
  user: AgentUser;
}

/** New agent's first login: no token, a short-lived changeToken for the password change. */
export interface PasswordChangeRequired {
  passwordChangeRequired: true;
  /** Short-lived (15 min). */
  changeToken: string;
  /** first_login, or the 90-day password expired. */
  reason?: 'first_login' | 'expired';
}

export type LoginResponse = LoginSuccess | PasswordChangeRequired;

export interface ChangePasswordBody {
  oldPassword: string;
  newPassword: string;
}

/** PUT /mobile/auth/push-token: the phone got a new notification token. */
export interface PushTokenBody {
  pushToken: string;
}

export interface MeResponse {
  user: AgentUser;
}

export type LoginErrorCode = 'INVALID_CREDENTIALS' | 'AGENTS_ONLY' | 'KYC_PENDING' | 'KYC_REJECTED' | 'NO_PRODUCT' | 'RATE_LIMITED';

/** Password changed from More: this phone stays logged in, the agent's other phones are logged out. */
export interface PasswordChanged {
  changed: boolean;
}
