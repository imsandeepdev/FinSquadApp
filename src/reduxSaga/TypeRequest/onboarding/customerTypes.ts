/** Onboarding · the customer and the customer file (5, customer file, PATCH). */
import type { IncomeAssessment, LoanFrequency, SavedCoApplicant, SavedNominee, UtilisationBody } from '../loan';
import { FieldLevels } from '../master/masterTypes';
import { Consent } from './consentTypes';
import { Aadhaar } from './aadhaarTypes';
import { LivePhoto } from './livePhotoTypes';
import { Address, Personal } from './profileTypes';
import { CustomerDocument, OtherKyc } from './kycTypes';
import { CreditCheck } from './creditCheckTypes';

/** 5. pan follows lookups.fields.pan (left out when blank), the rest is required. dob is "DD/MM/YYYY", age 18 to 60. */
export interface CustomerFormBody {
  name: string;
  mobile: string;
  gender: string;
  dob: string;
  pan?: string;
  pin: string;
  village: string;
  /** One of `schemes` of 3; left out while not decided. A wrong one comes back in `fields.productId`. */
  productId?: number;
}

/** 5 after 89 and 90: name, birth date, gender and address are those of the card. `mobile` is the customer's own (the consent OTP goes there); `pin` and `village` only when she lives elsewhere now. */
export interface CustomerByAadhaarBody {
  verificationId: number;
  mobile: string;
  pin?: string;
  village?: string;
  productId?: number;
}

/** 5: by Aadhaar, or the form typed by hand (no internet, or no Aadhaar OTP can come). */
export type CreateCustomerBody = CustomerFormBody | CustomerByAadhaarBody;

/** PATCH /customers/:id: only the changed fields. Mobile locks after OTP, name and DOB after Aadhaar. */
export type UpdateCustomerBody = Partial<CustomerFormBody>;

export type OnboardingScreen =
  | 'CONSENT'
  | 'AADHAAR_KYC'
  | 'FACE_MATCH'
  | 'PERSONAL_DETAILS'
  | 'ADDRESS'
  | 'OTHER_KYC'
  | 'CREDIT_CHECK'
  | 'INCOME_ASSESSMENT'
  | 'LOAN_APPLICATION'
  | 'CENTER'
  | 'GROUP'
  | 'LOAN_CONFIRMATION'
  | 'APPLICATION_HUB'
  | 'PRE_DISBURSEMENT'
  | 'LOAN_ACCOUNT'
  | 'REPEAT_LOAN';

export interface NextAction {
  step: string;
  screen: OnboardingScreen;
  text: string;
  hint: string | null;
  /** REPEAT_LOAN only: the repaid loan for 75 and 76. */
  loanAccountId?: number;
}

export type StepStatus = 'done' | 'current' | 'pending' | 'failed' | 'blocked';

export interface OnboardingStep {
  key: string;
  label: string;
  title: string;
  status: StepStatus;
  at: string | null;
  note?: string;
}

export type EligibilityStatus = 'Pending' | 'Eligible' | 'Not Eligible';

export interface CustomerLocks {
  mobile: boolean;
  nameAndDob: boolean;
  /** Voter ID. */
  ids: boolean;
  /** PAN (14): a missing one may still be added while no application is open. Older servers leave it out: then `ids`. */
  pan?: boolean;
}

export interface Customer {
  id: number;
  customerNo: string;
  name: string;
  mobile: string;
  gender: string;
  dob: string;
  dobLabel: string;
  age: number;
  pan: string | null;
  pin: string;
  village: string;
  /** The scheme chosen on the first step; the file's `fields` are those of this scheme. null: not decided. */
  scheme?: { id: number; name: string } | null;
  branch: string;
  officer: string;
  capturedAt: string;
  kycStatus: string;
  /** true: that field is read-only in the form. */
  locked: CustomerLocks;
  /** null: the saved address can still be changed (13). A text: why not any more (GRT requested, loan with credit); show it. */
  addressLock?: string | null;
  /** false: another officer brought this customer in. Show the file, but no button that changes it. Missing (older server) = may edit. */
  canEdit?: boolean;
}

export interface ApplicationRef {
  id: number;
  applicationNo: string;
  /** Draft, Submitted, Cancelled, ... */
  status: string;
  submittedAt?: string | null;
  /** 1 = the first loan. */
  cycle?: number;
  /** Started with 76. */
  repeat?: boolean;
}

/** DECLINED: the customer did not want the loan (39). */
export type DecisionOutcome = 'SENT_BACK' | 'SANCTIONED' | 'REJECTED' | 'DECLINED';

/** What the credit team decided on the web panel (stage 7); null in the file before that. */
/** One thing credit asked to fix on a sent-back loan (`decision.fixes`): its own line, its state and the screen that fixes it. */
export interface DecisionFix {
  code: 'INCOME' | 'APPLICATION' | 'DOCUMENT' | (string & {});
  /** DOCUMENT: which one. */
  type?: string;
  title: string;
  screen: string;
  required: boolean;
  done: boolean;
  at: string | null;
  note: string | null;
}

/** One line of the approval trail (`trail`); `at` null = still to come. */
export interface TrailStep {
  key: 'filed' | 'grt' | 'kfs' | 'returned' | 'submitted' | 'sanctioned' | 'credit' | (string & {});
  title: string;
  role: string;
  by?: string | null;
  at: string | null;
  note?: string | null;
}

export interface CreditDecision {
  outcome: DecisionOutcome;
  applicationNo: string;
  at: string;
  /** null on REJECTED and DECLINED. */
  by: string | null;
  /** SENT_BACK: credit's note. REJECTED: what the customer was told. */
  reason: string | null;
  /** SENT_BACK: everything credit asked to fix. */
  fixes?: DecisionFix[];
  // SANCTIONED only
  requestedAmount?: number;
  requestedTenureMonths?: number;
  sanctioned?: { amount: number; tenureMonths: number; interestRate: number; instalment: number; validUntil: string };
  conditions?: { id: number; text: string; stage?: string; status?: string }[];
  /** Credit approved other terms: the customer accepts a revised KFS (36 to 38). */
  revisedKfsRequired?: boolean;
  /** REJECTED only: the end of the 30-day cool-off. */
  newApplicationAfter?: string | null;
}

/** GET /customers/:id and every onboarding save return this. Steps not done yet are null. */
export interface CustomerFile {
  customer: Customer;
  /** The version of each form on the server: sent back as X-Base-Version with 12, 13, 14 and 18, so another person's change is not overwritten. */
  versions?: { personal?: string; address?: string; ids?: string; income?: string } | null;
  /** Who did what and when, oldest first; null before an application exists. */
  trail?: TrailStep[] | null;
  steps: OnboardingStep[];
  doneCount: number;
  totalSteps: number;
  progress: string;
  /** null when onboarding stops (e.g. credit check failed). */
  nextAction: NextAction | null;
  eligibilityStatus: EligibilityStatus;
  consent: Consent | null;
  aadhaar: Aadhaar | null;
  livePhoto: LivePhoto | null;
  personal: Personal | null;
  address: Address | null;
  otherKyc: OtherKyc | null;
  /** What OTHER_KYC asks, as the panel sets it. */
  documents: CustomerDocument[];
  /** The chosen scheme's documents; null until the loan application is saved. */
  loanDocuments?: CustomerDocument[] | null;
  /** Levels of the fields, and the form switches `livePhoto`, `personalForm`, `addressForm`, `idsForm`, `coIncome` (hidden = the whole form is off). */
  fields?: FieldLevels;
  creditCheck: CreditCheck | null;
  /** 18. null until the first income save. */
  income: IncomeAssessment | null;
  application: ApplicationRef | null;
  /** Stages 3 to 6, null until done. */
  loanApplication: LoanApplicationSummary | null;
  center: CenterSummary | null;
  group: GroupSummary | null;
  confirmation: ConfirmationSummary | null;
  /** The running loan (60); null before the payout and after the loan is closed. */
  loanAccountId?: number | null;
  decision?: CreditDecision | null;
  vendorMode: string;
}

/** Stage 3 in the file: the saved form (20) and its quote. */
export interface LoanApplicationSummary {
  productId?: number;
  productCode?: string;
  productName?: string;
  amount?: number;
  tenureMonths?: number;
  frequency?: LoanFrequency;
  purpose?: string;
  purposeNote?: string | null;
  insurance?: boolean;
  instalment?: number;
  coApplicant?: SavedCoApplicant | null;
  nominee?: SavedNominee | null;
  utilisation?: { [K in keyof UtilisationBody]: UtilisationBody[K] | null } | null;
}

/** Stage 4 in the file: the customer's center (26). */
export interface CenterSummary {
  id?: number;
  code?: string;
  name?: string;
  status?: string;
  meetingFrequency?: LoanFrequency;
  meetingDay?: number;
  meetingTime?: string;
  village?: string;
}

/** Stage 5 in the file: the customer's group (31). */
export interface GroupSummary {
  id?: number;
  code?: string | null;
  name?: string;
  /** Forming, CGT, GRT requested, GRT scheduled, Active, GRT failed. */
  status?: string;
  memberCount?: number;
}

/** Stage 6 in the file: the accepted KFS (38). */
export interface ConfirmationSummary {
  kfsId?: number;
  acceptedAt?: string;
  language?: string;
  sha256?: string;
  signatures?: { role: string; name: string; mode: string; signedAt: string }[];
}

/** 5: 201 new, 200 with resumed true when this agent started the customer before. */
export interface CreateCustomerResponse extends CustomerFile {
  resumed: boolean;
}
