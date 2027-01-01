/** Auth helpers: device fields for login, role mapping, login error text. */
import { Platform } from 'react-native';
import type { UserRole } from '../../../common/utils/provider/roleProvider';
import { keepPending } from '../../Config';
import { ApiError } from '../../TypeRequest/common/apiTypes';
import { AgentUser, BranchManager, DeviceFields, LoginRefusal, LoginResponse, LoginSuccess, RegisterWaiting, RememberedLogin } from '../../TypeRequest/auth/authTypes';

type Info = typeof import('react-native-device-info').default;

const deviceInfo = (): Info | null => {
  try {
    return require('react-native-device-info').default as Info;
  } catch {
    return null;
  }
};

/** deviceId, deviceName, platform, appVersion for the login body. deviceId must not change until reinstall. */
export const getDeviceFields = async (): Promise<DeviceFields> => {
  const info = deviceInfo();
  const deviceId = info ? await info.getUniqueId() : 'unknown-device';
  let deviceName = info?.getModel() || (Platform.OS === 'ios' ? 'iPhone' : 'Android phone');
  try {
    const named = await info?.getDeviceName();
    if (named && !/^(iphone|ipad|android|unknown)$/i.test(named.trim())) deviceName = named.trim();
  } catch {
    // Model name is enough.
  }
  return {
    deviceId,
    deviceName,
    platform: Platform.OS === 'ios' ? 'ios' : 'android',
    appVersion: info?.getVersion() || '1.0.0',
  };
};

export const MIN_PASSWORD = 8;

/** Why a new password would be refused (WEAK_PASSWORD), or null. The server also refuses common words and the agent's own name, mobile or code. */
export const passwordProblem = (next: string, old: string): string | null => {
  if (next.length < MIN_PASSWORD) return `Use at least ${MIN_PASSWORD} characters.`;
  if (!/[a-z]/i.test(next) || !/\d/.test(next)) return 'Use at least one letter and one digit.';
  return next === old ? 'Use a password different from the old one.' : null;
};

export const isLoginSuccess = (res: LoginResponse): res is LoginSuccess => 'token' in res && !!res.token;

const ROLE_BY_LABEL: Record<string, UserRole> = {
  'field officer': 'FIELD_OFFICER',
  'credit officer': 'CREDIT_OFFICER',
  'branch manager': 'BRANCH_MANAGER',
};

/** Server sends the role as a label ("Field Officer"); the app's RoleProvider uses UserRole. */
export const roleFromUser = (user: Pick<AgentUser, 'role'> | null | undefined): UserRole =>
  ROLE_BY_LABEL[user?.role.trim().toLowerCase() ?? ''] ?? 'FIELD_OFFICER';

/** Staff ID as HR writes it: capitals and digits, no spaces. */
export const cleanStaffId = (text: string) => text.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 20);

/** What a refused login or registration carries next to its code. */
export const refusalOf = (error: ApiError): LoginRefusal => (error.data ?? {}) as LoginRefusal;

/** "Ramesh Kumar · 9810000001", or the name alone, or nothing. */
export const managerLine = (m: BranchManager | null | undefined) => (m ? [m.name, m.mobile].filter(Boolean).join(' · ') : '');

/**
 * Kept on the phone once someone has registered it, logged in on it, or said "Already registered? Log in": from then on the app
 * opens on Login. Before that (the very first opening) it opens on "Register this phone".
 */
export const PHONE_KNOWN = 'phone.known';
export const markPhoneKnown = () => keepPending(PHONE_KNOWN, true).catch(() => undefined);

/** The officer who logged in on this phone last: Login then shows their badge and asks only the password. "Not <name>?" removes it. */
export const REMEMBERED_LOGIN = 'login.remembered';
export const rememberLogin = (staffId: string, user: Pick<AgentUser, 'name' | 'branch' | 'role'>) =>
  keepPending(REMEMBERED_LOGIN, { staffId, name: user.name, branch: user.branch ?? null, role: user.role ?? null } satisfies RememberedLogin).catch(() => undefined);
export const forgetLogin = () => keepPending(REMEMBERED_LOGIN, null).catch(() => undefined);

/** Key of the waiting registration kept on the phone (keepPending): the waiting screen opens again after a restart. */
export const REGISTER_WAITING = 'register.waiting';

export const waitingFrom = (staffId: string, from: LoginRefusal): RegisterWaiting => ({
  staffId,
  requestedAt: from.requestedAt ? String(from.requestedAt) : undefined,
  branchManager: from.branchManager ?? null,
});

/** "25 Dec, 4:10 pm" for the day a request was sent or a block ends. */
export const dayAndTimeText = (iso: string | null | undefined) =>
  iso ? new Date(iso).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }) : '';

/** Wrong or old OTP on 81 / 86: the box turns red and the agent types again. */
export const isOtpError = (error: ApiError) => ['OTP_INCORRECT', 'OTP_EXPIRED', 'OTP_LOCKED'].includes(error.code);

/** Text for the Login screen per the doc's login error table. */
export const loginErrorText = (error: ApiError): string => {
  switch (error.code) {
    case 'INVALID_CREDENTIALS':
      return error.attemptsLeft !== undefined
        ? `${error.message} · ${error.attemptsLeft} attempt(s) left`
        : error.message;
    case 'KYC_PENDING':
    case 'KYC_REJECTED':
    case 'NO_PRODUCT':
    case 'ACCOUNT_INACTIVE':
      return `${error.message} Please meet your branch manager.`;
    case 'DEVICE_REJECTED': {
      const reason = refusalOf(error).rejectReason;
      return reason ? `${error.message} Reason: ${reason}` : error.message;
    }
    case 'AGENT_BLOCKED': {
      const { blockReason, until, branchManager } = refusalOf(error);
      return [
        error.message,
        blockReason ? `Reason: ${blockReason}.` : '',
        until ? `Until ${dayAndTimeText(until)}.` : 'Until your branch opens it again.',
        managerLine(branchManager) ? `Branch Manager: ${managerLine(branchManager)}` : '',
      ].filter(Boolean).join(' ');
    }
    case 'RATE_LIMITED':
      return error.retryAfterSec !== undefined ? `${error.message} Try again in ${error.retryAfterSec}s.` : error.message;
    default:
      // AGENTS_ONLY and anything else: the server's text.
      return error.message;
  }
};
