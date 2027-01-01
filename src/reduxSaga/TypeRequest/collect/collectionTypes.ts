/** Collection · loans to collect from, loan account, payment (59 to 63), with the promise and Autopay result (22 Dec 2026). */

export type CollectView = 'today' | 'overdue' | 'upcoming' | 'all';

/** The customer's promise to pay the rest. OPEN: the day is still ahead; KEPT: paid by then; BROKEN: the day passed. */
export interface LoanPromise {
  date: string;
  amount: number;
  /** The label, e.g. "Wages are late". */
  reason: string;
  status: 'OPEN' | 'KEPT' | 'BROKEN';
}

/** The last Autopay the office sent to the bank. SENT: no result yet, take no money; FAILED: collect it in cash or by UPI. */
export interface LoanAutopay {
  status: 'SENT' | 'PAID' | 'FAILED';
  amount: number;
  reason: string | null;
  sentAt: string;
}

/** When a customer may be called, India time. `open` is only right at the moment of the answer: use from / to with the phone's clock. */
export interface ContactHours {
  from: string;
  to: string;
  open: boolean;
}

/** The last call or visit (73). */
export interface LastFollowup {
  kind: FollowupKind;
  label: string;
  at: string;
}

export interface CollectionItem {
  loanId: number;
  loanNo: string;
  customerId: number;
  name: string;
  /** Masked. */
  mobile: string;
  /** Full number, only for the Call button: the officer's own customers, and the branch's people who may call. */
  phone?: string | null;
  /** 30 Dec 2026: this person may take a payment on the loan. The row opens the loan card; Collect stands there (60 `canCollect`). */
  canCollect?: boolean;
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
  /** Paid and approved by the branch. */
  instalmentsPaid: number;
  /** Received, not approved by the branch yet: show Pending, not Paid. */
  instalmentsPending?: number;
  pendingAmount?: number;
  promise?: LoanPromise | null;
  autopay?: LoanAutopay | null;
  /** null: nothing paid yet. */
  lastPaidAt?: string | null;
  lastFollowup?: LastFollowup | null;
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
  contact?: ContactHours;
  items: CollectionItem[];
}

export interface CollectionsQuery {
  view: CollectView;
  q?: string;
}

/** PENDING: all of it received, the branch has not approved it yet. */
export type InstalmentStatus = 'PENDING' | 'PAID' | 'PARTIAL' | 'OVERDUE' | 'DUE' | 'UPCOMING' | 'CANCELLED';

export interface LoanInstalment {
  no: number;
  dueDate: string;
  amount: number;
  principal: number;
  interest: number;
  paid: number;
  left: number;
  paidOn: string | null;
  /** Interest not charged because of a pay-off. */
  interestWaived?: number;
  /** The part that waits for the branch. */
  pending?: number;
  /** Paid before its day. */
  advance?: boolean;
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
  /** The promise taken with this payment (no status). */
  promise?: Omit<LoanPromise, 'status'> | null;
  /** PENDING: the collection officer checks it; CHECKED: the branch manager approves it. null: needs none (Autopay). */
  approval?: ReceiptApproval | null;
  /** The instalments it paid; empty when reversed. */
  covers?: { no: number; date: string; amount: number; advance: boolean }[];
}

export interface ReceiptApproval {
  status: 'PENDING' | 'CHECKED' | 'APPROVED';
  checkedBy: string | null;
  checkedAt: string | null;
  approvedBy: string | null;
  approvedAt: string | null;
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
  /** REPAID (every instalment), PAID_OFF (68) or COOLING_OFF_EXIT. */
  closedReason?: 'REPAID' | 'PAID_OFF' | 'COOLING_OFF_EXIT' | null;
  instalments: number;
  /** Approved by the branch. */
  instalmentsPaid: number;
  /** Received, waiting for the branch. */
  instalmentsPending?: number;
  /** The money that waits for the branch: already counted in dueNow, overdue, leftToPay and most. */
  pendingAmount?: number;
  paid: number;
  overdue: number;
  missed: number;
  overdueSince: string | null;
  daysLate: number;
  dueToday: number;
  /** Overdue and today's instalment. */
  dueNow: number;
  next: { no: number; date: string; amount: number } | null;
  /** The most that can be taken now: all that is due and ONE instalment ahead. 0 when that one is paid, today is its day, or an earlier payment waits for the branch. */
  most: number;
  /** The next instalment may be taken from this day on (YYYY-MM-DD); null = no day holds it back. */
  collectFrom?: string | null;
  /** Rupees that wait for the branch's approval: nothing in advance until they show as Paid. */
  waitsForBranch?: number;
  /** The first 3 days after the payout: until then the customer may return the loan and gets the refundable fees back. */
  returnableUntil?: string | null;
  leftToPay: number;
  outstanding: number;
  canCollect: boolean;
  /** Show "Pay off loan" (67, 68). */
  canPayOff?: boolean;
  /** Show "Repeat loan" (75): the customer repaid it. */
  canRepeat?: boolean;
  /** Why not. */
  blocked: string | null;
  /** Interest a pay-off did not charge. */
  interestWaived?: number;
  autopay?: LoanAutopay | null;
  promise?: LoanPromise | null;
  /** The choices of the promise form of 61. */
  promiseReasons?: { value: string; label: string }[];
  /** The farthest promise day, in days from today. */
  promiseDays?: number;
  /** Show "Record a call or visit" (73): something is due and it is the officer's own customer. */
  canFollowUp?: boolean;
  contact?: ContactHours;
  /** The last 20 calls and visits, newest first. */
  followups?: Followup[];
  followupsTotal?: number;
  /** The choices of 73; `reached` outcomes need a note or a promise. */
  followupKinds?: { value: FollowupKind; label: string; outcomes: { value: string; label: string; reached: boolean }[] }[];
  schedule: LoanInstalment[];
  receipts: LoanReceipt[];
  modes: { value: PayModeCode; label: string }[];
  paidByOptions: { value: string; label: string }[];
  /** The notes that can be counted: 500, 200, ... Empty when `noteCount` is HIDDEN. */
  notes: number[];
  noteCount?: NoteCount;
}

/**
 * Counting notes and coins, a panel setting (28 Dec 2026) in 60, 64 and 70. HIDDEN: only the amount. OPTIONAL: counting may be skipped.
 * Read from every answer, never kept on the phone; a missing key (older server) is REQUIRED.
 */
export type NoteCount = 'REQUIRED' | 'OPTIONAL' | 'HIDDEN';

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
  /** CASH, by `noteCount`: REQUIRED must add up to the amount, OPTIONAL only when counted, HIDDEN never sent. */
  denominations?: Denominations;
  /** Required when amount is less than dueNow: why, and the day the rest comes (YYYY-MM-DD). amount left out = all that stays due. */
  promise?: { reason: string; date: string; amount?: number };
  /** Kept on the phone only: a pay-off (68), sent to its own path, without this flag. */
  payoff?: true;
}

export interface PaymentResponse {
  receipt: LoanReceipt;
  /** Saved by an earlier try. */
  repeated: boolean;
  loan: LoanAccount;
}

/** What the payment sheet fills; the saga adds the clientRef. */
export type PaymentForm = Omit<PaymentBody, 'clientRef'>;

// ---------- 73. Overdue follow-up ----------

export type FollowupKind = 'CALL' | 'VISIT';

export interface Followup {
  id: number;
  kind: FollowupKind;
  outcome: string;
  label: string;
  note: string | null;
  /** What was due at that time. */
  due: number;
  at: string;
  by: { id: number; name: string } | null;
  promise: Omit<LoanPromise, 'status'> | null;
}

/** 73. SPOKE and MET need a note or a promise, and only they may carry a promise (the rules of 61). */
export interface FollowupBody {
  clientRef: string;
  kind: FollowupKind;
  outcome: string;
  note?: string;
  promise?: { reason: string; date: string; amount?: number };
}

export type FollowupForm = Omit<FollowupBody, 'clientRef'>;

export interface FollowupResponse {
  followup: Followup;
  repeated: boolean;
  loan: LoanAccount;
}

// ---------- 64 to 66. Cash in hand ----------
