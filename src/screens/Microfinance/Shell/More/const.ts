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
  /** Toast shown when there is no target. */
  soon?: string;
}

export const PROFILE_TAGS = { product: 'Microfinance (JLG)', book: '6 centers · 86 customers' };

export const MENU: MenuItem[] = [
  { icon: 'navigation', title: 'How the loan journey works', subtitle: '10 stages · who does what', to: { route: MFI_ROUTES.JOURNEY_GUIDE } },
  { icon: 'file', title: 'Applications', subtitle: '13 in progress · 2 need you', to: { tab: TABS.CUSTOMERS, params: { segment: 'applications' } } },
  { icon: 'phone', title: 'Follow-ups', subtitle: '3 due today · 1 overdue', soon: 'Follow-ups open in a later release' },
  { icon: 'sync', title: 'Sync status', subtitle: '14 waiting · 2 need attention', count: 14, to: { route: MFI_ROUTES.SYNC_QUEUE } },
  { icon: 'banknote', title: 'Disbursement status', subtitle: '3 pending · 12 completed today', to: { route: MFI_ROUTES.DISBURSEMENT } },
  { icon: 'alert', title: 'Overdue list', subtitle: '4 members · promises due', to: { route: MFI_ROUTES.OVERDUE } },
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
