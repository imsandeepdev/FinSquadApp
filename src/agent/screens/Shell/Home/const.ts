import { IconName } from '../../../../common/components';
import { ToneName } from '../../../../common/res/colors/theme.types';
import { TABS } from '../../const';

export type Target = { route: string; params?: object } | { tab: (typeof TABS)[keyof typeof TABS]; params?: object };

/** The offline demo (long press on the greeting): the sync queue grouped by kind (the same 14 records as the Sync queue screen). */
export const WAITING_TO_SYNC: { icon: IconName; title: string; subtitle: string; count: number }[] = [
  { icon: 'wallet', title: 'Collections · Bhatpur Center 01', subtitle: '10 receipts · OFF-7F2A-0031 to 0040', count: 10 },
  { icon: 'userPlus', title: 'Customer onboarding', subtitle: 'Savitri Verma · Anita Kushwaha', count: 2 },
  { icon: 'trending', title: 'Income assessment', subtitle: 'Kamla Yadav · APP-1067', count: 1 },
  { icon: 'users', title: 'CGT session', subtitle: 'Durga JLG-3 · CGT 2', count: 1 },
];

export const WAITING_TOTAL = WAITING_TO_SYNC.reduce((n, r) => n + r.count, 0);

export interface AttentionItem {
  icon: IconName;
  tone: ToneName;
  title: string;
  sub: string;
  count: number;
  /** A screen or tab; `customerId`: that customer's file is read and its next step opens (the payout papers). */
  to: Target | { customerId: number };
}
