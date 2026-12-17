/** Loan steps of one customer: income (17, 18), loan application (19, 20), loan confirmation (36 to 39). */
import type { ApplicationRef, CustomerFile } from './onboardingTypes';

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
  /** Trading sales only, 1-100. */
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
  landAcres?: number;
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
  insurancePercent: number | null;
  /** false for Emergency: send no `utilisation`. */
  utilisationRequired: boolean;
}

export interface CoApplicantBody {
  name: string;
  /** One of `relations` (HUSBAND, ...). */
  relation: string;
  /** DD/MM/YYYY; 18-70 years. */
  dob: string;
  /** Blank = the borrower's mobile. */
  mobile?: string;
  occupation?: string;
}

export interface NomineeBody {
  /** Default true. When false, name / relation / dob (18+) are required. */
  sameAsCoApplicant: boolean;
  name?: string;
  relation?: string;
  dob?: string;
  mobile?: string;
}

export interface UtilisationBody {
  assetOrActivity: string;
  quotationAmount: number;
  ownContribution: number;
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
  coApplicant: CoApplicantBody;
  nominee?: NomineeBody;
  /** Required unless the scheme says utilisationRequired false. */
  utilisation?: UtilisationBody;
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
  /** The saved form in the shape PUT takes (co-applicant mobile masked). */
  form: ApplicationBody | null;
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

/** KFS loan block: amount, instalment, instalments, firstDueDate, totalRepayable ... (documented loosely: all optional). */
export interface KfsLoan {
  amount?: number;
  tenureMonths?: number;
  frequency?: string;
  roi?: number;
  apr?: number;
  instalment?: number;
  instalments?: number;
  firstDueDate?: string;
  totalRepayable?: number;
  totalFees?: number;
  netDisbursal?: number;
  [key: string]: unknown;
}

/** The KFS on the application's terms. The same terms give the same sha256. */
export interface Kfs {
  sha256: string;
  loan?: KfsLoan;
  fees?: { name?: string; total?: number }[];
  totalFees?: number;
  netDisbursal?: number;
  apr?: number;
  prepaymentCharges?: string | number;
  penalCharges?: string | number;
  coolingOffDays?: number;
  grievance?: string | { name?: string; [key: string]: unknown };
  schedule?: ScheduleRow[];
  [key: string]: unknown;
}

/** 36. ready is true once the group has passed its GRT and nothing else is open. */
export interface ConfirmationView {
  customerId: number;
  application: ApplicationRef;
  ready: boolean;
  errors: ConfirmationBlocker[];
  kfs: Kfs | null;
  consents: LoanConsentText[];
  borrower: { name: string; mobile: string };
  coApplicant: { name: string; relation: string } | null;
  languages: { value: string; label: string }[];
  declineReasons: { code: DeclineReason; label: string }[];
  /** After confirming: kfsId, acceptedAt, language, sha256, signatures. */
  confirmation: Record<string, unknown> | null;
}

/** 37. The OTP is bound to the KFS hash: changed terms need a new OTP. */
export interface ConfirmationOtpResponse {
  sentTo: string;
  expiresInSeconds: number;
  resendAfterSec: number;
}

/** 38. Every consent of 36 with its version; both signatures. */
export interface ConfirmBody {
  language: string;
  otp: string;
  readAloud?: boolean;
  consents: { type: string; version: string }[];
  signatures: { borrower: PadSignature; coApplicant?: PadSignature };
  latitude?: number;
  longitude?: number;
}

/** 38: the customer file (application Submitted). */
export interface ConfirmResponse extends CustomerFile {
  kfsId?: number;
  sha256?: string;
}

/** 39. note 5-300 letters, required for OTHER. */
export interface DeclineBody {
  reason: DeclineReason;
  note?: string;
}
