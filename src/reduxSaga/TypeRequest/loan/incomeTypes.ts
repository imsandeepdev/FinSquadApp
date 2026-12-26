/** Loan · household income (17, 18). */
import type { ApplicationRef, CustomerFile } from '../onboarding';
import type { FieldLevels } from '../master/masterTypes';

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
