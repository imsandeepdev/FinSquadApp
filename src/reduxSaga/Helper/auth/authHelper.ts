/** Auth helpers: device fields for login, role mapping, login error text. */
import { Platform } from 'react-native';
import type { UserRole } from '../../../utils/provider/roleProvider';
import { ApiError } from '../../TypeRequest/common/apiTypes';
import { AgentUser, DeviceFields, LoginResponse, LoginSuccess } from '../../TypeRequest/auth/authTypes';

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

export const MIN_PASSWORD = 10;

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
    case 'RATE_LIMITED':
      return error.retryAfterSec !== undefined ? `${error.message} Try again in ${error.retryAfterSec}s.` : error.message;
    default:
      // AGENTS_ONLY and anything else: the server's text.
      return error.message;
  }
};
