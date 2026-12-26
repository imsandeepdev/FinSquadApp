/** Loan · household income (17, 18). */
import type { ApplicationRef, CustomerFile } from '../onboarding';
import type { FieldLevels } from '../master/masterTypes';

export type IncomeCategory = 'Agriculture' | 'Manufacturing' | 'Trading' | 'Service' | 'Salary';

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
  /** A code of lookups.income.activityTypes. Needed for a business, left out for a salary. */
  activityType?: string;
  /** Salary only, and needed there; its one line is SALARY, a month. */
  employerName?: string | null;
  jobTitle?: string | null;
  yearsInActivity?: number;
  placeOfBusiness?: string;
  workers?: number;
  seasonality?: string;
  activeMonthsPerYear?: number;
  landAcres?: number | null;
  /** At least one income line above 0. */
  lines: IncomeLine[];
}

/** Another earner of the household, or the co-applicant (25 Dec 2026). Codes: lookups.income.relations, lookups.occupation. */
export interface IncomeEarner {
  name: string;
  relation: string;
  /** Needed for SON and DAUGHTER. */
  unmarried?: boolean | null;
  incomeType: 'SALARY' | 'BUSINESS';
  occupation: string;
  /** After the costs, for a business. */
  monthlyIncome: number;
  /** From the server: false = saved, but it does not raise the loan ("Recorded only"). */
  counted?: boolean;
  relationLabel?: string;
  occupationLabel?: string;
}

/** 18. Up to 3 activities; `householdExpenses.FOOD` above 0 is required. Count only husband, wife, unmarried children. */
export interface IncomeBody {
  activities: IncomeActivity[];
  /** The other earners at home, up to lookups.income.maxMembers. */
  members?: IncomeEarner[];
  coApplicant?: IncomeEarner;
  /** Never SPOUSE_EARNINGS together with a spouse in members or coApplicant (400). */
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
  coApplicantIncome?: number;
  /** With the counted income of `members`. */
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
  /** Only when OTP e-KYC lowers the amount: shown under it. */
  eligibleNote?: string | null;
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
  members?: IncomeEarner[];
  coApplicant?: IncomeEarner | null;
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
