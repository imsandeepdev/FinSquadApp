/** Loan · loan application (19, 20). */
import type { ApplicationRef, CustomerDocument, CustomerFile } from '../onboarding';
import type { FieldLevels } from '../master/masterTypes';

export type LoanFrequency = 'WEEKLY' | 'FORTNIGHTLY' | 'MONTHLY';

/** Credit-life insurance: SINGLE the customer, DOUBLE also the co-applicant (needs one). */
export type InsuranceCover = 'NONE' | 'SINGLE' | 'DOUBLE';

export interface Scheme {
  id: number;
  code: string;
  name: string;
  minAmount: number;
  amountStep: number;
  /** 0 = the income does not allow this scheme. */
  eligibleAmount: number;
  tenures: number[];
  frequencies: LoanFrequency[];
  purposes: string[];
  interestRate: number;
  /** Insurance as a share of the loan or a fixed ₹ amount; both null: no insurance on this scheme. */
  insurancePercent: number | null;
  insuranceAmount: number | null;
  /** What can be chosen, each with its price (25 Dec 2026). DOUBLE only when the panel has a fee for both. */
  insuranceCovers?: { cover: Exclude<InsuranceCover, 'NONE'>; percent: number | null; amount: number | null }[];
  /** The two sides of each Aadhaar card, first 8 digits covered (upload with 15); empty when the field is hidden. */
  peopleDocuments?: { nominee?: CustomerDocument[] };
  /** YYYY-MM-DD: not offered before this day. */
  startsOn: string | null;
  /** Only when another rule lowers the amount (OTP e-KYC: at most ₹60,000 in 12 months): shown under the amount. */
  eligibleNote?: string | null;
  /** Levels of coApplicant, nominee, utilisation.*, coApplicant.mobile / .occupation, nominee.mobile. */
  fields: FieldLevels;
  /** The scheme's documents, uploaded with 15; needed to confirm the loan, not to save it. */
  documents: CustomerDocument[];
}

export interface CoApplicantBody {
  name: string;
  /** One of `relations` (HUSBAND, ...). */
  relation: string;
  /** DD/MM/YYYY; 18-70 years. */
  dob: string;
  /** Blank = the saved own number, else the borrower's. */
  mobile?: string;
  /** Drops a saved own number: the borrower's is used again. */
  sharesBorrowerMobile?: boolean;
  /** A code of lookups.occupation. */
  occupation?: string;
}

export interface NomineeBody {
  /** Default true; false when there is no co-applicant. When false, name / relation / dob (18+) are required. */
  sameAsCoApplicant: boolean;
  name?: string;
  relation?: string;
  dob?: string;
  mobile?: string;
  /** Of a nominee who is not the co-applicant. Only the last 4 digits, never the whole number. */
  aadhaarLast4?: string;
}

/** Only the fields the scheme shows (`utilisation.*` levels). */
export interface UtilisationBody {
  assetOrActivity?: string;
  ownContribution?: number;
  supplierName?: string;
  expectedExtraIncome?: number;
}

/** 20. Amount from the scheme minimum, in its steps, up to eligibleAmount. Once a center is chosen, frequency must be the center's. */
export interface ApplicationBody {
  productId: number;
  amount: number;
  tenureMonths: number;
  frequency: LoanFrequency;
  /** One of the scheme's purposes, or "Other" with purposeNote (5-300 letters). */
  purpose: string;
  purposeNote?: string;
  /** One of the scheme's insuranceCovers, or NONE. (Older apps sent `insurance: true` = SINGLE.) */
  insuranceCover?: InsuranceCover;
  /** Left out when the scheme hides it, or leaves it optional and it is blank. */
  coApplicant?: CoApplicantBody;
  /** Needed with insurance whatever the scheme says. */
  nominee?: NomineeBody;
  utilisation?: UtilisationBody;
}

/** The co-applicant as 19 and the file give it back: mobile masked (null = the borrower's), dob YYYY-MM-DD. */
export interface SavedCoApplicant {
  name: string;
  relation: string;
  relationLabel?: string;
  dob: string;
  mobile: string | null;
  sharesBorrowerMobile?: boolean;
  occupation?: string | null;
}

export interface SavedNominee {
  sameAsCoApplicant: boolean;
  name?: string | null;
  relation?: string | null;
  relationLabel?: string;
  dob?: string | null;
  mobile?: string | null;
  aadhaarLast4?: string | null;
}

/** 19 `form`: what was saved with 20, as the server keeps it. coApplicant is null when the loan has none. */
export interface SavedApplication {
  productId: number;
  productName?: string;
  amount: number;
  tenureMonths: number;
  frequency: LoanFrequency;
  purpose: string;
  purposeNote?: string | null;
  insurance?: boolean;
  insuranceCover?: InsuranceCover | null;
  coApplicant: SavedCoApplicant | null;
  nominee: SavedNominee | null;
  utilisation: { [K in keyof UtilisationBody]: UtilisationBody[K] | null } | null;
  /** Masked. */
  borrowerMobile?: string;
}

export interface FeeLine {
  name: string;
  base: number;
  gst: number;
  total: number;
  optional: boolean;
}

export interface ScheduleRow {
  no: number;
  /** YYYY-MM-DD, on the center's meeting day; null until a center is chosen (then no date column). */
  date?: string | null;
  /** The day it would have been due: a holiday moved it. */
  movedFrom?: string | null;
  instalment: number;
  principal: number;
  interest: number;
  balance: number;
}

export interface LoanQuote {
  amount: number;
  tenureMonths: number;
  frequency: LoanFrequency;
  instalmentLabel: string;
  instalment: number;
  instalments: number;
  lastInstalment?: number;
  monthlyEquivalent: number;
  roi: number;
  totalInterest: number;
  totalRepayable: number;
  feeLines: FeeLine[];
  totalFees: number;
  netDisbursal: number;
  apr: number;
  schedule: ScheduleRow[];
}

/** 20: CO_APPLICANT_DIFFERS is a warning, not an error. */
export interface ApplicationFlag {
  code: string;
  message: string;
}

/** 19. form and quote are null until the first save. */
export interface ApplicationView {
  customerId: number;
  application: ApplicationRef;
  incomeEligible: boolean;
  eligibleLoanAmount: number | null;
  /** Per month. */
  maxAffordableInstalment: number | null;
  loanCycle: number;
  schemes: Scheme[];
  relations: string[];
  /** The co-applicant named in the household income: an empty form is filled with it. */
  incomeCoApplicant?: { name: string; relation: string; occupation?: string | null } | null;
  /** The scheme the customer came for (5 `productId`): chosen first in an empty form. */
  preferredProductId?: number | null;
  form: SavedApplication | null;
  /** Repeat loan, nothing saved yet: the last loan's form to fill in (amount, insurance and utilisation empty). Null after the first save. */
  previous?: (Omit<SavedApplication, 'amount'> & { amount: number | null }) | null;
  /** Why the saved form must be saved again: the scheme's settings changed after it. */
  problems?: string[];
  quote: LoanQuote | null;
}

/** 20: the customer file with the priced quote and flags. */
export interface ApplicationSaveResponse extends CustomerFile {
  quote: LoanQuote | null;
  flags: ApplicationFlag[];
}

// ---------- Loan confirmation (36 to 39) ----------
