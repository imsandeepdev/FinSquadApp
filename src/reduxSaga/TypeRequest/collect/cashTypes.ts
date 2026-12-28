/** Collection · cash in hand and deposits (64 to 66). */
import type { UploadFile } from '../common/apiTypes';
import { Denominations, NoteCount } from './collectionTypes';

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
  /** Handed in today. */
  depositedToday?: number;
  /** Deposited, not yet counted by the branch. */
  waiting: number;
  limit: number;
  /** A warning only: nothing is refused. */
  overLimit: boolean;
  cashiers: { id: number; name: string; role?: string }[];
  depositTo: { value: DepositTo; label: string }[];
  notes: number[];
  noteCount?: NoteCount;
  /** The last 30. */
  deposits: Deposit[];
  /** What this officer collected (cash and UPI) that waits for the collection officer, then the branch manager. */
  approvals?: { toCheck: { count: number; amount: number }; toApprove: { count: number; amount: number } };
}

/** 65, as it is kept on the phone: the slip's photo is not kept (a saved deposit comes back without it). */
export interface DepositBody {
  clientRef: string;
  /** noteCount HIDDEN or OPTIONAL: what is deposited. REQUIRED: left out, the server adds up the notes. */
  amount?: number;
  /** noteCount REQUIRED; OPTIONAL only when counted. */
  denominations?: Denominations;
  to: DepositTo;
  receivedBy?: number;
  reference?: string;
  reason?: string;
}

export type DepositForm = Omit<DepositBody, 'clientRef'> & { file?: UploadFile };

// ---------- 87. The officer's own receipts ----------

/** Whose turn: the officer hands in the cash, the branch counts it, the collection officer checks, the branch manager approves. null = nothing left. */
export type ReceiptTurn = 'DEPOSIT' | 'COUNT' | 'CHECK' | 'APPROVE';

export interface OwnReceipt {
  id: number;
  receiptNo: string;
  loanId: number;
  loanNo: string;
  customerId: number;
  name: string;
  group: string | null;
  center: string | null;
  amount: number;
  mode: 'CASH' | 'UPI' | (string & {});
  reference: string | null;
  collectedAt: string;
  /** REVERSED: taken back, not in `total`. */
  status: 'POSTED' | 'REVERSED';
  /** UPI starts at CHECK. */
  turn: ReceiptTurn | null;
  /** What of this receipt's cash is still with the officer. */
  toDeposit: number;
  checkedBy: string | null;
  checkedAt: string | null;
  approvedBy: string | null;
  approvedAt: string | null;
}

export type CountAmount = { count: number; amount: number };
export type ReceiptsWaiting = { deposit: CountAmount; count: CountAmount; check: CountAmount; approve: CountAmount };

/** 87. One day (`day`, today when left out) or, with view=waiting, all that the branch has not approved yet. */
export interface OwnReceipts {
  today: string;
  day: string;
  view: 'day' | 'waiting';
  total: { count: number; amount: number; cash: number; upi: number };
  waiting: ReceiptsWaiting;
  items: OwnReceipt[];
}

export type ReceiptsQuery = { day?: string; view?: 'waiting' };

export interface DepositResponse {
  deposit: Deposit;
  repeated: boolean;
  cash: Cash;
}
