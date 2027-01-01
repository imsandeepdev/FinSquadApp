import { IconName } from '../../components';

/** Small reassurance chips under the welcome line. */
export const TRUST_CHIPS: { icon: IconName; label: string }[] = [
  { icon: 'lock', label: 'Secure' },
  { icon: 'shieldCheck', label: 'RBI-registered' },
  { icon: 'smartphone', label: 'One phone for one person' },
];

/**
 * The roles a person can choose on Login (31 Dec 2026, the user's wish). The server knows no role at login: the app compares the
 * choice with `user.role` of the answer. `server` holds the names the server uses for it. A role made new on the panel is not in
 * this list until it is added here.
 */
export const LOGIN_ROLES: { label: string; about: string; icon: IconName; server: string[] }[] = [
  { label: 'Loan Agent', about: 'Customers, groups and collection', icon: 'users', server: ['Field Officer', 'Loan Agent'] },
  { label: 'Branch Manager', about: 'Approvals, money and the whole branch', icon: 'briefcase', server: ['Branch Manager'] },
  { label: 'Credit Manager', about: 'Loan approval and documents', icon: 'stamp', server: ['Credit Manager'] },
  { label: 'Operations Executive', about: 'Payouts, deposits and Autopay', icon: 'banknote', server: ['Operations Executive'] },
  { label: 'Collections Executive', about: 'Collection checks, cash and overdue', icon: 'wallet', server: ['Collections Executive'] },
  { label: 'Compliance Officer', about: 'KYC documents and the audit log', icon: 'shieldCheck', server: ['Compliance Officer'] },
  { label: 'Relationship Manager', about: 'Leads and the agents of the team', icon: 'userCheck', server: ['Relationship Manager'] },
  { label: 'Telecaller', about: 'Calls the business leads', icon: 'phone', server: ['Telecaller'] },
];
/** Chosen when Login opens: most people of a branch are agents. */
export const DEFAULT_ROLE = LOGIN_ROLES[0].label;
/** The chosen role is the one the server gave. */
export const roleFits = (chosen: string, serverRole: string | null | undefined) =>
  !!LOGIN_ROLES.find(r => r.label === chosen)?.server.some(name => name.toLowerCase() === (serverRole ?? '').trim().toLowerCase());

/** 899 -> "14:59" */
export const formatClock = (seconds: number): string =>
  `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`;
