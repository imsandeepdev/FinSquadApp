import { IconName } from '../../components';

/** Indian mobile: 10 digits starting 6-9 (the server checks it too). */
export const MOBILE_RE = /^[6-9]\d{9}$/;
/** New password on first login: at least this many characters. */
export const MIN_NEW_PASSWORD = 8;

/** Small reassurance chips under the welcome line. */
export const TRUST_CHIPS: { icon: IconName; label: string }[] = [
  { icon: 'lock', label: 'Secure' },
  { icon: 'shieldCheck', label: 'RBI-registered' },
  { icon: 'smartphone', label: 'Device-bound' },
];

/** 899 -> "14:59" */
export const formatClock = (seconds: number): string =>
  `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`;
