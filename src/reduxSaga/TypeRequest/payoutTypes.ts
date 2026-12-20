/** After credit's approval: the customer's loans (40), co-applicant (41 to 46), payout papers (47 to 57), payouts (58). */
import type { UploadFile } from '.';
import type { LoanConsentText, PadSignature } from './loanTypes';

export type Language = 'en' | 'hi';

// ---------- 40. The customer's loans ----------

export type CustomerLoanStatus = 'RUNNING' | 'OVERDUE' | 'APPROVED' | 'PAID_OUT' | 'CLOSED';

/** One LoanSetu loan of the person, whoever filed it. The figures are null while there is no loan account: never show 0 then. */
export interface CustomerLoan {
  applicationId: number;
  applicationNo: string;
  loanNo: string | null;
  product: string;
  status: CustomerLoanStatus;
  amount: number;
  instalment: number | null;
  frequency?: string;
  instalments?: number | null;
  instalmentsPaid?: number | null;
  paid: number | null;
  outstanding: number | null;
  leftToPay?: number | null;
  overdue: number | null;
  nextDueDate: string | null;
  officer: string | null;
  branch?: string | null;
}

export interface CustomerLoans {
  customerId: number;
  items: CustomerLoan[];
  totals: { running: number; amount: number; outstanding: number; overdue: number; instalmentPerMonth: number };
  /** The last credit report in total; null without one. */
  otherLenders: { lenders: number; outstanding: number; instalmentPerMonth: number; overdue: number; checkedAt: string } | null;
}

// ---------- 41 to 46. Co-applicant ----------

export interface CoApplicant {
  name: string;
  relation: string;
  /** YYYY-MM-DD. */
  dob: string;
  /** Masked. */
  mobile: string;
  /** The OTP goes to the customer's own mobile. */
  sharesBorrowerMobile: boolean;
  consent: { done: boolean; at: string | null; language: Language | null };
  aadhaar: { done: boolean; at: string | null; last4: string | null; problem: string | null; nameOnAadhaar: string | null };
  credit: {
    done: boolean;
    score: number | null;
    lenders: number | null;
    outstanding: number | null;
    passed: boolean | null;
    /** Why the report breaks a limit: credit decides, the officer does nothing. */
    reasons: string[];
    accepted: boolean;
    waitingForCredit: boolean;
  };
  done: boolean;
  /** null: nothing left for the officer (`done` says whether it is finished). */
  next: 'CONSENT' | 'AADHAAR' | 'CREDIT_CHECK' | null;
}

export interface CoApplicantView {
  coApplicant: CoApplicant;
  consents: Record<Language, LoanConsentText[]>;
}

export interface CoApplicantConsentBody {
  otp: string;
  language: Language;
  /** Must be true for Hindi; the officer ticks it. */
  readAloud: boolean;
  consents: { type: string; version: string }[];
}

/** 44. dob (DD/MM/YYYY) only when the card's date differs from the loan application. */
export interface CoApplicantAadhaarBody {
  aadhaarNumber: string;
  dob?: string;
}

export interface OtpSent {
  sentTo: string;
  expiresInSeconds: number;
  resendAfterSec: number;
}

// ---------- 47 to 55. Payout papers ----------

export type PaperStatus = 'done' | 'todo' | 'failed';
export type PaperOwner = 'officer' | 'operations' | 'credit' | 'customer';
/** What the row opens. The server may send others (INSURANCE): then no button. */
export type PaperAction = 'CO_APPLICANT' | 'BANK_ACCOUNT' | 'AGREEMENT' | 'MANDATE' | 'CENTER_DECLARATION' | 'CONDITION' | 'LOAN_CONFIRMATION';

export interface PaperItem {
  key: string;
  label: string;
  owner: PaperOwner;
  status: PaperStatus;
  detail: string | null;
  action: PaperAction | (string & {}) | null;
  /** CONDITION only. */
  conditionId?: number;
  evidence?: { documentId: number; name: string } | null;
}

export type RepaymentModeCode = 'CASH' | 'UPI' | 'AUTOPAY';

export interface BankAccount {
  id: number;
  last4: string;
  maskedNumber: string;
  ifsc: string;
  bankName: string;
  accountType: string;
  holderNameEntered: string;
  beneficiaryName: string | null;
  nameMatchScore: number | null;
  status: 'Verified' | 'Failed' | (string & {});
  failureReason: string | null;
  /** 48 only: why it cannot be used, in words. */
  problem?: string | null;
}

export interface Signer {
  name: string;
  role: string;
  status: string;
  signedAt: string | null;
  mobileLast4: string | null;
  failureReason: string | null;
  /** The signing page, to open on this phone when the signer has none. */
  signUrl: string | null;
}

export interface Agreement {
  id: number;
  version: number;
  /** Pending, Signed, Failed, Expired. */
  status: string;
  createdAt: string;
  expiresAt: string | null;
  signedAt: string | null;
  problem: string | null;
  /** Under the base URL, with the token; not under /mobile. */
  documentPath: string | null;
  signedDocumentPath: string | null;
  signers: Signer[];
}

export type MandateTypeCode = 'ENACH' | 'UPI_AUTOPAY';

export interface Mandate {
  id: number;
  type: MandateTypeCode;
  /** Initiated, Active, Failed. */
  status: string;
  umrn: string | null;
  maxAmount: number;
  startDate: string;
  endDate: string;
  bankLast4: string | null;
  vpa: string | null;
  failureReason: string | null;
  lastLinkSentAt: string | null;
  authUrl: string | null;
}

export type PayoutState = 'PAPERS' | 'READY' | 'REQUESTED' | 'SENT' | 'CHECKING' | 'RETRY' | 'PAID';

export interface PayoutStatus {
  state: PayoutState;
  owner: PaperOwner | 'bank' | null;
  /** Ready to show. */
  text: string;
  action: string | null;
  netAmount: number | null;
  mode: string | null;
  utr: string | null;
  requestedAt: string | null;
  paidAt: string | null;
}

/** 47, and the answer of 48 to 55. `items` is drawn as it comes. */
export interface PayoutPapers {
  customerId: number;
  customer: { name: string };
  application: { id: number; applicationNo: string; status: string };
  items: PaperItem[];
  done: number;
  total: number;
  ready: boolean;
  /** The money is on its way: nothing changes any more. */
  payoutStarted: boolean;
  payout: { netAmount: number; loanAmount: number; fees: number; instalment: number; instalments: number; frequency: string };
  repaymentModes: { value: RepaymentModeCode; label: string }[];
  repaymentMode: RepaymentModeCode;
  /** The account the loan is paid into; null until one passed. */
  bankAccount: BankAccount | null;
  lastTried: BankAccount | null;
  /** Name match percentage an account needs. */
  nameMatchNeeded: number;
  agreement: Agreement | null;
  mandate: Mandate | null;
  coApplicant: CoApplicant | null;
  center: { id: number; name: string } | null;
  schedule: { no: number; date: string; instalment: number }[];
  payoutStatus: PayoutStatus;
  loanAccountId: number | null;
}

export interface BankAccountBody {
  accountNumber: string;
  ifsc: string;
  accountHolderName: string;
  accountType: 'Savings' | 'Current';
}

/** 48: 200 also when the account failed, so read `result`. */
export interface BankAccountResponse extends PayoutPapers {
  result: BankAccount;
}

/** 52. replace: start again after a failed (or instead of a waiting) one. */
export interface MandateBody {
  mandateType: MandateTypeCode;
  vpa?: string;
  replace?: boolean;
}

export interface ConditionEvidenceArgs {
  conditionId: number;
  file: UploadFile;
}

// ---------- 56, 57. Center declaration ----------

export interface CenterDeclaration {
  center: { id: number; name: string; code: string | null };
  /** null: nobody can sign yet (no group of the center passed its GRT). */
  leader: { customerId: number; name: string } | null;
  texts: Record<Language, { version: string; points: string[] }>;
  members: { customerId: number; name: string; group: string; leader: boolean }[];
  needed: boolean;
  loans: { applicationId: number; applicationNo: string; name: string; amount: number; covered: boolean }[];
  last: { signedAt: string; signedBy: string; membersPresent: number; memberCount: number } | null;
}

export interface DeclarationBody {
  language: Language;
  version: string;
  membersPresent: number[];
  /** Needed in every language. */
  readAloud: true;
  signature: PadSignature;
}

// ---------- 58. Payouts ----------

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
