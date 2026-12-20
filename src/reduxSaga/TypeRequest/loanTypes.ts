/** Loan steps of one customer: income (17, 18), loan application (19, 20), loan confirmation (36 to 39). */
import type { ApplicationRef, CustomerDocument, CustomerFile } from './onboardingTypes';
import type { FieldLevels } from './masterTypes';

// ---------- Income assessment (17, 18) ----------

export type IncomeCategory = 'Agriculture' | 'Manufacturing' | 'Trading' | 'Service';
export type IncomePeriod = 'DAY' | 'WEEK' | 'MONTH' | 'SEASON' | 'YEAR';

/** One income or expense line; codes from lookups.income.businessIncome / businessExpenses. */
export interface IncomeLine {
  item: string;
  amount: number;
  /** Default MONTH. */
  period?: IncomePeriod;
  /** Needed for DAY (working days a year, 1-366) and SEASON (crops a year, 1-3). */
  timesPerYear?: number;
  /** Business income only, 1-100. */
  marginPct?: number;
}

export interface IncomeActivity {
  category: IncomeCategory;
  /** A code of lookups.income.activityTypes. */
  activityType: string;
  yearsInActivity?: number;
  placeOfBusiness?: string;
  workers?: number;
  seasonality?: string;
  activeMonthsPerYear?: number;
  landAcres?: number | null;
  /** At least one income line above 0. */
  lines: IncomeLine[];
}

/** 18. Up to 3 activities; `householdExpenses.FOOD` above 0 is required. Count only husband, wife, unmarried children. */
export interface IncomeBody {
  activities: IncomeActivity[];
  otherIncome?: Record<string, number>;
  householdExpenses: Record<string, number>;
  declaredOtherEmi?: number;
}

export type IncomeRuleCode = 'HOUSEHOLD_INCOME_ABOVE_CAP' | 'OBLIGATION_ABOVE_CAP' | 'NO_SURPLUS' | 'ELIGIBLE_BELOW_MINIMUM';

export interface IncomeProductLimit {
  id: number;
  code: string;
  name: string;
  tenureMonths: number;
  eligibleAmount: number;
}

export interface IncomeResult {
  businessIncome?: number;
  businessExpenses?: number;
  netBusinessIncome: number;
  otherHouseholdIncome: number;
  householdIncomeMonthly: number;
  householdExpenses: number;
  existingObligationMonthly: number;
  declaredOtherEmi: number;
  monthlySurplus: number;
  annualHouseholdIncome: number;
  incomeCap: number;
  incomeCapOk: boolean;
  obligationRatioPercent: number | null;
  obligationCapPercent: number;
  obligationCapOk: boolean;
  surplusOk: boolean;
  /** Per month. */
  maxAffordableInstalment: number;
  /** The largest over the schemes. */
  eligibleLoanAmount: number;
  eligible: boolean;
  failedRules: { code: IncomeRuleCode; message: string }[];
  /** Per scheme; on GET /income and PUT only. */
  products?: IncomeProductLimit[];
}

/** The saved assessment, in the customer file and on 17. Each activity line carries its `monthly` figure and `label`. */
export interface IncomeAssessment {
  version: number;
  assessedAt?: string;
  assessedBy?: string;
  activities: (IncomeActivity & { lines: (IncomeLine & { monthly?: number; label?: string })[] })[];
  otherIncome: Record<string, number>;
  householdExpenses: Record<string, number>;
  declaredOtherEmi: number;
  result: IncomeResult;
}

export interface BureauSummary {
  score: number | null;
  activeLenders: number;
  outstanding: number;
  monthlyObligation: number;
  maxDpd24m: number;
  checkedAt: string;
  bureau: string;
}

/** 17. income is null until the first save. */
export interface IncomeView {
  customerId: number;
  application: ApplicationRef;
  bureau: BureauSummary | null;
  /** Levels of placeOfBusiness, yearsInActivity, workers, seasonality. */
  fields?: FieldLevels;
  income: IncomeAssessment | null;
}

/** 18: the customer file with the new income version. */
export interface IncomeSaveResponse extends CustomerFile {
  version?: number;
}

// ---------- Loan application (19, 20) ----------

export type LoanFrequency = 'WEEKLY' | 'FORTNIGHTLY' | 'MONTHLY';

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
  /** YYYY-MM-DD: not offered before this day. */
  startsOn: string | null;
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
}

/** Only the fields the scheme shows (`utilisation.*` levels). */
export interface UtilisationBody {
  assetOrActivity?: string;
  quotationAmount?: number;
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
  insurance?: boolean;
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

/** 20: UTILISATION_GAP is a warning, not an error. */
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
  form: SavedApplication | null;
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

export type SignatureMode = 'SIGN' | 'THUMB';
export type Witness = 'GROUP_LEADER' | 'CENTER_LEADER' | 'FIELD_OFFICER';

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
  /** columns: no, instalment, principal, interest, balance. */
  schedule: { title: string; columns: string[] };
}

/** 36. ready is true once the group has passed its GRT and nothing else is open. */
export interface ConfirmationView {
  customerId: number;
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
  confirmation: { acceptedAt?: string; docLink?: { url: string; expiresAt: string } | null } | null;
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
