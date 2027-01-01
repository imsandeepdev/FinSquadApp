/** Payout · the checklist: bank account, repayment mode, agreement, Autopay, conditions (47 to 55). */
import type { UploadFile } from '../common/apiTypes';

export type PaperStatus = 'done' | 'todo' | 'failed';

export type PaperOwner = 'officer' | 'operations' | 'credit' | 'customer';

/** What the row opens. The server may send others (INSURANCE): then no button. */
export type PaperAction = 'BANK_ACCOUNT' | 'AGREEMENT' | 'MANDATE' | 'CENTER_DECLARATION' | 'CONDITION' | 'LOAN_CONFIRMATION';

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
  /** 30 Dec 2026. false: the customer is another agent's. The papers are shown; no button and no choice changes them. */
  canEdit?: boolean;
  payout: { netAmount: number; loanAmount: number; fees: number; instalment: number; instalments: number; frequency: string };
  repaymentModes: { value: RepaymentModeCode; label: string }[];
  /** null: the officer chooses first (`repayment_mode` item). */
  repaymentMode: RepaymentModeCode | null;
  /** The account the loan is paid into; null until one passed. */
  bankAccount: BankAccount | null;
  lastTried: BankAccount | null;
  /** Name match percentage an account needs. */
  nameMatchNeeded: number;
  agreement: Agreement | null;
  mandate: Mandate | null;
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
