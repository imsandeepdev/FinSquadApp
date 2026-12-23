/** Collection · cash in hand and deposits (64 to 66). */
import type { UploadFile } from '../common/apiTypes';
import { Denominations } from './collectionTypes';

export type DepositTo = 'CASHIER' | 'BANK';

export interface Deposit {
  id: number;
  depositNo: string;
  amount: number;
  cashBefore: number;
  left: number;
  reason: string | null;
  denominations: Denominations;
  to: DepositTo;
  receivedBy: { id: number; name: string } | null;
  reference: string | null;
  hasSlip: boolean;
  depositedAt: string;
  /** PENDING: the branch has not counted it yet. */
  status: 'PENDING' | 'VERIFIED' | 'REJECTED';
  checkedBy: string | null;
  checkedAt: string | null;
  note: string | null;
}

export interface Cash {
  /** Below 0 when a receipt was reversed after its cash was deposited. */
  cashInHand: number;
  fromEarlierDays: number;
  collectedToday: number;
  /** Deposited, not yet counted by the branch. */
  waiting: number;
  limit: number;
  /** A warning only: nothing is refused. */
  overLimit: boolean;
  cashiers: { id: number; name: string; role?: string }[];
  depositTo: { value: DepositTo; label: string }[];
  notes: number[];
  /** The last 30. */
  deposits: Deposit[];
  /** What this officer collected (cash and UPI) that waits for the collection officer, then the branch manager. */
  approvals?: { toCheck: { count: number; amount: number }; toApprove: { count: number; amount: number } };
}

/** 65, as it is kept on the phone: the slip's photo is not kept (a saved deposit comes back without it). */
export interface DepositBody {
  clientRef: string;
  denominations: Denominations;
  to: DepositTo;
  receivedBy?: number;
  reference?: string;
  reason?: string;
}

export type DepositForm = Omit<DepositBody, 'clientRef'> & { file?: UploadFile };

export interface DepositResponse {
  deposit: Deposit;
  repeated: boolean;
  cash: Cash;
}
