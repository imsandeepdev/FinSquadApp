import { IconName } from '../../components';

/** Small reassurance chips under the welcome line. */
export const TRUST_CHIPS: { icon: IconName; label: string }[] = [
  { icon: 'lock', label: 'Secure' },
  { icon: 'shieldCheck', label: 'RBI-registered' },
  { icon: 'smartphone', label: 'Device-bound' },
];

/** 899 -> "14:59" */
export const formatClock = (seconds: number): string =>
  `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`;
