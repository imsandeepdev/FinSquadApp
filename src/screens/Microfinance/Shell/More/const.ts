import { IconName } from '../../../../components';
import { MFI_ROUTES } from '../../../../utils/const';
import { TABS } from '../../const';

export type Target = { route: string; params?: object } | { tab: (typeof TABS)[keyof typeof TABS]; params?: object };

export interface MenuItem {
  icon: IconName;
  title: string;
  subtitle: string;
  /** Grey count pill instead of the chevron. */
  count?: number;
  /** No target = nothing to open yet (Follow-ups, Help have no screen in the prototype). */
  to?: Target;
  /** Opens the change-password sheet. */
  password?: boolean;
  /** Toast shown when there is no target. */
  soon?: string;
}

export const MENU: MenuItem[] = [
  { icon: 'navigation', title: 'How the loan journey works', subtitle: '10 stages · who does what', to: { route: MFI_ROUTES.JOURNEY_GUIDE } },
  { icon: 'file', title: 'Applications', subtitle: '13 in progress · 2 need you', to: { tab: TABS.CUSTOMERS, params: { segment: 'applications' } } },
  { icon: 'phone', title: 'Follow-ups', subtitle: '3 due today · 1 overdue', soon: 'Follow-ups open in a later release' },
  { icon: 'sync', title: 'Sync status', subtitle: '14 waiting · 2 need attention', count: 14, to: { route: MFI_ROUTES.SYNC_QUEUE } },
  { icon: 'banknote', title: 'Payouts', subtitle: 'Approved loans and where their money is', to: { route: MFI_ROUTES.PAYOUTS } },
  { icon: 'alert', title: 'Overdue list', subtitle: 'Who is late, longest first', to: { tab: TABS.COLLECT, params: { view: 'overdue' } } },
  { icon: 'wallet', title: 'Cash in hand', subtitle: 'What you hold · deposits', to: { route: MFI_ROUTES.CASH } },
  { icon: 'lock', title: 'Change password', subtitle: 'Your other phones are logged out', password: true },
  { icon: 'user', title: 'Profile & settings', subtitle: 'Language, dark mode, device', to: { route: MFI_ROUTES.PROFILE } },
  { icon: 'help', title: 'Help', subtitle: 'Training videos · call the branch', soon: 'Help opens in a later release' },
];

/** Demo shortcuts to the screens other roles see (same app, role decides the screens). */
export const ROLE_VIEWS: MenuItem[] = [
  { icon: 'users', title: 'Branch Manager', subtitle: 'GRT requests', to: { route: MFI_ROUTES.GRT_REQUESTS } },
  { icon: 'shieldCheck', title: 'Credit Manager', subtitle: 'Credit review', to: { route: MFI_ROUTES.CREDIT_REVIEW } },
  { icon: 'clipboard', title: 'Operations', subtitle: 'Mark ready', to: { route: MFI_ROUTES.PRE_DISBURSEMENT, params: { role: 'operations' } } },
  { icon: 'banknote', title: 'Finance', subtitle: 'Disbursement queue', to: { route: MFI_ROUTES.DISBURSEMENT, params: { role: 'finance' } } },
];
