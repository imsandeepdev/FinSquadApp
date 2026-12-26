/** Payout · the co-applicant’s consent, Aadhaar and credit report (41 to 46). */
import type { LoanConsentText } from '../loan';

export type Language = 'en' | 'hi';

// ---------- 40. The customer's loans ----------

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
