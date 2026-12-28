/** Loan · loan confirmation: KFS, OTP, signatures, decline (36 to 39). */
import type { ApplicationRef, CustomerFile } from '../onboarding';
import { FeeLine, ScheduleRow } from './applicationTypes';

export type SignatureMode = 'SIGN' | 'THUMB';

/** Always the field officer (28 Dec 2026). */
export type Witness = 'FIELD_OFFICER';

/** Pad signature as a PNG data URL (300 to 300,000 characters); THUMB needs a witness. */
export interface PadSignature {
  image: string;
  mode: SignatureMode;
  witness?: Witness;
}

export interface ConfirmationBlocker {
  stage: string;
  /** The screen that fixes it (CREDIT_CHECK, INCOME_ASSESSMENT, LOAN_APPLICATION, CENTER, GROUP). */
  screen: string;
  message: string;
}

export interface LoanConsentText {
  /** kfs_explained, bureau_reporting, joint_liability, ... */
  type: string;
  version: string;
  title: string;
  text: string;
}

export type DeclineReason = 'AMOUNT_TOO_LOW' | 'INTEREST_TOO_HIGH' | 'INSTALMENT_TOO_HIGH' | 'CHANGED_MIND' | 'FAMILY_DISAGREEMENT' | 'OTHER';

/** KFS loan block. */
export interface KfsLoan {
  productName?: string;
  amount?: number;
  tenureMonths?: number;
  frequency?: string;
  interestRate?: number;
  instalmentLabel?: string;
  instalment?: number;
  instalments?: number;
  lastInstalment?: number;
  totalInterest?: number;
  totalRepayable?: number;
  /** YYYY-MM-DD, estimated until the money is paid out. */
  firstDueDate?: string;
}

/** The KFS on the application's terms. The same terms give the same sha256. */
export interface Kfs {
  sha256: string;
  loan?: KfsLoan;
  fees?: { lines: FeeLine[]; totalFees: number; insurancePremium?: number };
  netDisbursal?: number;
  apr?: number;
  prepaymentCharges?: string | number;
  penalCharges?: string | number;
  coolingOffDays?: number;
  nominee?: { name: string; relation?: string } | null;
  grievance?: { officer?: string; phone?: string; email?: string; ombudsman?: string };
  schedule?: ScheduleRow[];
}

/** 36 `revised`: credit approved other terms than the customer accepted. */
export interface RevisedTerms {
  askedAmount: number;
  askedTenureMonths: number;
  amount: number;
  tenureMonths: number;
}

/** 36: the same KFS as ready rows in the asked language. The app draws these and adds no labels of its own. */
export interface KfsText {
  language: string;
  version: string;
  title: string;
  /** A warning to show on top; null when there is none. */
  notice: string | null;
  sections: { title: string; rows: { label: string; value: string; strong: boolean }[] }[];
  /** columns: no, instalment, principal, interest, balance; dueColumn: the name of the date column. */
  schedule: { title: string; columns: string[]; dueColumn?: string };
}

/** 36. ready is true once the group has passed its GRT and nothing else is open. */
export interface ConfirmationView {
  customerId: number;
  /** The day of every instalment, in the order of `kfs.schedule`, "if the money is paid today"; movedFrom = a holiday moved it. */
  dueDates?: { date: string; movedFrom?: string | null }[];
  application: ApplicationRef;
  ready: boolean;
  /** Set while the customer must accept credit's other terms: show both, take the OTP and signatures again. */
  revised: RevisedTerms | null;
  errors: ConfirmationBlocker[];
  kfs: Kfs | null;
  kfsText?: KfsText | null;
  consents: LoanConsentText[];
  borrower: { name: string; mobile: string };
  /** null: the loan has none, only the borrower signs. */
  coApplicant: { name: string; relation: string } | null;
  languages: { value: string; label: string }[];
  declineReasons: { code: DeclineReason; label: string }[];
  /** Credit sent the loan back: show the reason and ask what was fixed (38 `fixNote`). */
  sentBack?: { reason: string; at: string } | null;
  /** After confirming. docLink: the KFS page the customer also got by SMS, valid 7 days; null when there is none. */
  confirmation: { acceptedAt?: string; sha256?: string; docLink?: { url: string; expiresAt: string } | null } | null;
}

/** 37. The OTP is bound to the KFS hash: changed terms need a new OTP. */
export interface ConfirmationOtpResponse {
  sentTo: string;
  expiresInSeconds: number;
  resendAfterSec: number;
}

/** 38. Every consent of 36 with its version; the co-applicant signs only when the loan has one. */
export interface ConfirmBody {
  language: string;
  otp: string;
  /** Must be true for Hindi or any THUMB; the officer ticks it, never the app. */
  readAloud?: boolean;
  /** What was fixed on a loan credit sent back, up to 300 characters; credit reads it. */
  fixNote?: string;
  consents: { type: string; version: string }[];
  signatures: { borrower: PadSignature; coApplicant?: PadSignature };
  latitude?: number;
  longitude?: number;
}

/** 38: the customer file (application Submitted). */
export interface ConfirmResponse extends CustomerFile {
  kfsId?: number;
  sha256?: string;
  /** A revised KFS was accepted: the loan stays Sanctioned. */
  revised?: boolean;
}

/** 39. note 5-300 letters, required for OTHER. */
export interface DeclineBody {
  reason: DeclineReason;
  note?: string;
}
