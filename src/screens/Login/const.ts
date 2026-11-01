import { IconName } from '../../components';
import { UserRole } from '../../utils/provider/roleProvider';

export const MAX_ATTEMPTS = 3;
export const LOCK_SECONDS = 15 * 60;
export const LOGIN_DELAY_MS = 700;

/** Client mock of the login API: this password stands for a 401 from the server. */
export const WRONG_PASSWORD = 'wrong';
export const MIN_PASSWORD = 6;
export const EMAIL_LOOKS_VALID = /^\S+@\S+\.\S+$/;

/** Demo only: the real app gets the role from the server's login response. */
export const ROLE_OPTIONS: { id: UserRole; label: string; icon: IconName }[] = [
  { id: 'FIELD_OFFICER', label: 'Field Officer', icon: 'mapPin' },
  { id: 'CREDIT_OFFICER', label: 'Credit Officer', icon: 'shieldCheck' },
  { id: 'BRANCH_MANAGER', label: 'Branch Manager', icon: 'building' },
];

/** Small reassurance chips under the welcome line. */
export const TRUST_CHIPS: { icon: IconName; label: string }[] = [
  { icon: 'lock', label: 'Secure' },
  { icon: 'shieldCheck', label: 'RBI-registered' },
  { icon: 'smartphone', label: 'Device-bound' },
];

/** 899 -> "14:59" */
export const formatClock = (seconds: number): string =>
  `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`;
