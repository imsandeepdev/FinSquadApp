/** Collection (59 to 63) and the officer's cash in hand (64 to 66). */
import type { UploadFile } from '.';

export type CollectView = 'today' | 'overdue' | 'upcoming' | 'all';

export interface CollectionItem {
  loanId: number;
  loanNo: string;
  customerId: number;
  name: string;
  /** Masked. */
  mobile: string;
  /** Full number, only for the Call button and only for the officer's own customers. */
  phone?: string | null;
  group: string | null;
  center: string | null;
  meetingTime: string | null;
  overdue: number;
  missed: number;
  daysLate: number;
  dueToday: number;
  paidToday: number;
  paidTodayBy: string | null;
  nextDueDate: string | null;
  nextAmount: number | null;
  outstanding: number;
  instalments: number;
  instalmentsPaid: number;
}

/** 59. summary, counts and late cover every loan; a search changes only items. */
export interface Collections {
  today: string;
  summary: {
    collectedToday: number; receiptsToday: number; cash: number; upi: number; autopay: number;
    dueToday: number; overdue: number; outstanding: number; loans: number;
  };
  counts: Record<CollectView, number>;
  /** Loans by days late: "1-30", "31-60", "61-90", "90+". */
  late: Record<string, number>;
  /** Loans left out of the list (at most 300 are sent). */
  more: number;
  items: CollectionItem[];
}

export interface CollectionsQuery {
  view: CollectView;
  q?: string;
}

export type InstalmentStatus = 'PAID' | 'PARTIAL' | 'OVERDUE' | 'DUE' | 'UPCOMING' | 'CANCELLED';

export interface LoanInstalment {
  no: number;
  dueDate: string;
  amount: number;
  principal: number;
  interest: number;
  paid: number;
  left: number;
  paidOn: string | null;
  status: InstalmentStatus;
}

export type PayModeCode = 'CASH' | 'UPI' | 'AUTOPAY';

export interface LoanReceipt {
  id: number;
  receiptNo: string;
  amount: number;
  mode: PayModeCode;
  reference: string | null;
  paidBy: string;
  principal: number;
  interest: number;
  collectedAt: string;
  collectedBy: { id: number; name: string } | null;
  /** Reversed: the office took it back (reversalReason). */
  status: 'Posted' | 'Reversed' | (string & {});
  reversedAt: string | null;
  reversalReason: string | null;
}

/** 60. Every figure is the server's: the app adds nothing up. */
export interface LoanAccount {
  loanId: number;
  loanNo: string;
  status: 'ACTIVE' | 'OVERDUE' | 'CLOSED' | 'REVERSED';
  customer: { id: number; name: string; mobile: string };
  group: string | null;
  center: string | null;
  frequency: string;
  repaymentMode: string;
  principal: number;
  instalment: number;
  interestRate: number;
  disbursedOn: string;
  lastDueDate: string;
  closedAt: string | null;
  instalments: number;
  instalmentsPaid: number;
  paid: number;
  overdue: number;
  missed: number;
  overdueSince: string | null;
  daysLate: number;
  dueToday: number;
  /** Overdue and today's instalment. */
  dueNow: number;
  next: { no: number; date: string; amount: number } | null;
  /** The most that can be taken now; 0 when the next instalment is already paid. */
  most: number;
  leftToPay: number;
  outstanding: number;
  canCollect: boolean;
  /** Why not. */
  blocked: string | null;
  schedule: LoanInstalment[];
  receipts: LoanReceipt[];
  modes: { value: PayModeCode; label: string }[];
  paidByOptions: { value: string; label: string }[];
  /** The notes that can be counted: 500, 200, ... */
  notes: number[];
}

/** Notes counted: "500": how many; coins: their value in rupees. */
export type Denominations = Record<string, number>;

export interface PaymentBody {
  /** One id for one payment: sent again, the server answers the first receipt instead of saving twice. */
  clientRef: string;
  amount: number;
  mode: PayModeCode;
  /** UPI: 12 digits. */
  reference?: string;
  paidBy: string;
  /** CASH: must add up to the amount. */
  denominations?: Denominations;
}

export interface PaymentResponse {
  receipt: LoanReceipt;
  /** Saved by an earlier try. */
  repeated: boolean;
  loan: LoanAccount;
}

/** What the payment sheet fills; the saga adds the clientRef. */
export type PaymentForm = Omit<PaymentBody, 'clientRef'>;

// ---------- 64 to 66. Cash in hand ----------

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
