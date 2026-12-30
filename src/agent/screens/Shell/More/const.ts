import { IconName } from '../../../../common/components';
import { ToneName } from '../../../../common/res/colors/theme.types';
import { MFI_ROUTES } from '../../../../common/utils/const';
import { HomeData } from '../../../../reduxSaga/TypeRequest/home/homeTypes';
import { TABS } from '../../const';

export type Target = { route: string; params?: object } | { tab: (typeof TABS)[keyof typeof TABS]; params?: object };

export interface MenuItem {
  icon: IconName;
  title: string;
  subtitle: string;
  /** Grey count pill instead of the chevron. */
  count?: number;
  /** No target = nothing to open yet. */
  to?: Target;
  /** Opens the change-password sheet. */
  password?: boolean;
  /** Toast shown when there is no target. */
  soon?: string;
}

/** The big tiles under the profile: where the money is. They are not repeated in the sections below. */
export interface Shortcut {
  label: string;
  icon: IconName;
  tone: ToneName;
  to: Target;
}

export const SHORTCUTS: Shortcut[] = [
  { label: 'Disburse status', icon: 'banknote', tone: 'success', to: { route: MFI_ROUTES.PAYOUTS } },
  { label: 'Cash in hand', icon: 'wallet', tone: 'info', to: { route: MFI_ROUTES.CASH } },
  { label: 'Overdue list', icon: 'alert', tone: 'danger', to: { tab: TABS.COLLECT, params: { view: 'overdue' } } },
  { label: 'Applications', icon: 'file', tone: 'warning', to: { tab: TABS.CUSTOMERS, params: { segment: 'applications' } } },
];

export interface MenuSection {
  title: string;
  items: MenuItem[];
}

/** The menu; the counts come from Home (74), and it works without them (`home` null: offline, or not loaded yet). */
export const sections = (home: HomeData | null): MenuSection[] => [
  {
    title: 'Your work',
    items: [
      { icon: 'navigation', title: 'How the loan journey works', subtitle: '10 stages · who does what', to: { route: MFI_ROUTES.JOURNEY_GUIDE } },
      {
        icon: 'phone', title: 'Follow-ups',
        subtitle: home?.promises ? `${home.promises.today} promised for today · ${home.promises.broken} not kept` : 'Promises to pay that are still open',
        count: home?.promises ? home.promises.today + home.promises.broken : undefined,
        // The overdue list (59), only the loans with a promise that is not kept yet.
        to: { tab: TABS.COLLECT, params: { view: 'overdue', followUps: true } },
      },
      { icon: 'sync', title: 'Sync status', subtitle: '14 waiting · 2 need attention', count: 14, to: { route: MFI_ROUTES.SYNC_QUEUE } },
    ],
  },
  {
    title: 'Account',
    items: [
      { icon: 'lock', title: 'Change password', subtitle: 'Your other phones are logged out', password: true },
      { icon: 'settings', title: 'Settings', subtitle: 'Dark mode, password, log out', to: { route: MFI_ROUTES.PROFILE } },
      { icon: 'help', title: 'Help', subtitle: 'Call your Branch Manager', to: { route: MFI_ROUTES.HELP } },
    ],
  },
];

/** Demo shortcuts to the screens other roles see (same app, role decides the screens). */
export const ROLE_VIEWS: MenuItem[] = [
  { icon: 'users', title: 'Branch Manager', subtitle: 'GRT requests', to: { route: MFI_ROUTES.GRT_REQUESTS } },
  { icon: 'shieldCheck', title: 'Credit Manager', subtitle: 'Credit review', to: { route: MFI_ROUTES.CREDIT_REVIEW } },
  { icon: 'clipboard', title: 'Operations', subtitle: 'Mark ready', to: { route: MFI_ROUTES.PRE_DISBURSEMENT, params: { role: 'operations' } } },
  { icon: 'banknote', title: 'Finance', subtitle: 'Disbursement queue', to: { route: MFI_ROUTES.DISBURSEMENT, params: { role: 'finance' } } },
];
