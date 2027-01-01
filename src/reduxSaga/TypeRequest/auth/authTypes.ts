/** Auth: login (1), profile (2), password change, logout, and this phone's registration (79 to 86). */

/** What the Login screen sends; the saga adds the device fields. */
export interface LoginCredentials {
  /** HR's id of the agent, e.g. EMP0019. */
  staffId: string;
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
  /** Who the agent calls for help (Help screen); null when the branch has no active manager. */
  branchManager?: BranchManager | null;
  /** My branch (2, 27 Dec 2026): the officer's own mobile, the people above and the office. Any of them can be null: that card is left out. */
  mobile?: string | null;
  reportsTo?: ProfilePerson | null;
  areaManager?: ProfilePerson | null;
  branchDetail?: BranchOffice | null;
}

/** Someone the officer can call or mail (My profile). */
export interface ProfilePerson {
  name: string;
  mobile?: string | null;
  email?: string | null;
  role?: string | null;
}

export interface BranchOffice {
  address?: string | null;
  district?: string | null;
  state?: string | null;
  pincode?: string | null;
  latitude?: number | null;
  longitude?: number | null;
}

/** Who logged in on this phone last, kept on the phone for the welcome-back login. Never the password. */
export interface RememberedLogin {
  staffId: string;
  name: string;
  branch?: string | null;
  /** The role the server gave at the last login, for the badge. */
  role?: string | null;
}

export interface BranchManager {
  name: string;
  mobile: string | null;
  email?: string | null;
  /** "Branch Manager" (1 and 2, 27 Dec 2026). */
  role?: string | null;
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

export type LoginErrorCode =
  | 'INVALID_CREDENTIALS' | 'AGENTS_ONLY' | 'KYC_PENDING' | 'KYC_REJECTED' | 'NO_PRODUCT' | 'RATE_LIMITED'
  // The password is right, this phone may not log in (25 Dec 2026)
  | 'NOT_REGISTERED' | 'DEVICE_PENDING' | 'DEVICE_REJECTED' | 'DEVICE_OTHER' | 'AGENT_BLOCKED';

/** What the login errors of an unapproved phone carry next to `error` and `code` (read from ApiError.data). */
export interface LoginRefusal {
  /** DEVICE_PENDING */
  requestedAt?: string;
  branchManager?: BranchManager | null;
  /** DEVICE_REJECTED */
  rejectReason?: string | null;
  /** AGENT_BLOCKED; `until` null = until the branch opens it again. */
  blockReason?: string | null;
  until?: string | null;
  /** DEVICE_OTHER: the phone the agent is on, and the token for 83. */
  device?: { name: string; since: string; waiting: boolean };
  changeToken?: string;
}

// ---------- 79 to 86. Registering this phone, and a forgotten password (same three steps, `forgot: true`) ----------

/** 79 (staff ID + branch ID) or 84 (staff ID alone, on the approved phone). */
export interface RegisterStartPayload {
  staffId: string;
  branchId?: string;
  forgot?: boolean;
}

export interface RegisteredStaff {
  staffId: string;
  name: string;
  branch: string;
  /** Masked: XXXXXX0018. */
  mobile: string;
}

export interface RegisterStart {
  /** Valid 15 minutes; the Authorization of the next two calls. */
  registerToken: string;
  staff: RegisteredStaff;
  /** false for the Branch Manager: their own phone needs no approval (30 Dec 2026). Missing on an older server = needed. */
  needsApproval?: boolean;
}

/** 80 / 85: the password is judged, then the OTP goes to the mobile HR has. */
export interface RegisterOtpPayload {
  password: string;
  registerToken: string;
  forgot?: boolean;
}

export interface RegisterOtpSent {
  sentTo: string;
  expiresInSeconds: number;
  resendAfterSec: number;
}

/** 81 / 86. */
export interface RegisterFinishPayload extends RegisterOtpPayload {
  otp: string;
}

/** 81: the phone waits for the Branch Manager. Also kept on the phone, so the waiting screen is back after a restart. */
export interface RegisterWaiting {
  staffId: string;
  requestedAt?: string;
  branchManager?: BranchManager | null;
}

/** 81 answers `status: PENDING`; 86 answers `changed`. */
export interface RegisterFinish {
  /** APPROVED: the Branch Manager's own phone needs no approval, log in at once. */
  status?: 'PENDING' | 'APPROVED';
  requestedAt?: string;
  branchManager?: BranchManager | null;
  changed?: boolean;
}

/** 82. */
export interface RegisterStatus {
  status: 'PENDING' | 'APPROVED' | 'REJECTED' | 'NONE';
  requestedAt?: string;
  rejectReason?: string | null;
  branchManager?: BranchManager | null;
}

/** Password changed from More: this phone stays logged in, the agent's other phones are logged out. */
export interface PasswordChanged {
  changed: boolean;
}
