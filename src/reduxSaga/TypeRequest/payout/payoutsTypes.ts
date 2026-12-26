/** Payout · where each payout stands (58). */
import { PayoutState, PayoutStatus } from './papersTypes';

export type PayoutTab = 'pending' | 'completed';

export interface PayoutItem {
  customerId: number;
  name: string;
  applicationNo: string;
  group: string | null;
  center: string | null;
  netAmount: number;
  state: PayoutState;
  owner: PayoutStatus['owner'];
  text: string;
  action: string | null;
  paidAt: string | null;
  loanAccountId: number | null;
  loanNo: string | null;
}

/** With `q` the counts and amounts cover only what matches. */
export interface PayoutList {
  items: PayoutItem[];
  counts: { pending: number; completed: number };
  pendingAmount: number;
  today: { count: number; amount: number };
}

export interface PayoutQuery {
  status: PayoutTab;
  q?: string;
}
