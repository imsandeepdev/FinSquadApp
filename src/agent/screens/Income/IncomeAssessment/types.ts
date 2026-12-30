import type { IconName } from '../../../../common/components';
import type { Person } from '../../mock';

export type Category = 'agriculture' | 'manufacturing' | 'trading' | 'service' | 'salary';
export type Scenario = 'eligible' | 'incomeOverCap' | 'obligationOverCap';
/** Income (her earnings, other earners, other income) -> co-applicant -> expenses (business and home) -> result. */
export type Section = 'activity' | 'coApplicant' | 'expenses' | 'result';

/** Raw digits as typed ("18000", "0.5"); amounts are formatted only for display. */
export type Values = Record<string, string>;

/** type, seasonality and place are lookups.income codes; blank = not told. */
export interface Details {
  type: string;
  seasonality: string;
  place: string;
  years: string;
  workers: string;
  /** Months a year the activity runs; '' = 12. */
  months: string;
  /** Salary only. */
  employer: string;
  job: string;
}
export type DetailKey = keyof Details;

export interface Activity {
  id: number;
  category: Category;
  details: Details;
  /** By form line key; a lookup code the form has no line for sits under "in:CODE" / "ex:CODE" (monthly). */
  values: Values;
}
export type Draft = Pick<Activity, 'details' | 'values'>;

/** Another earner at home, or the co-applicant, as typed. */
export interface Earner {
  id: number;
  name: string;
  /** lookups.income.relations code. */
  relation: string;
  /** Asked for a son or daughter only. */
  unmarried: '' | 'yes' | 'no';
  incomeType: '' | 'SALARY' | 'BUSINESS';
  /** lookups.occupation code. */
  occupation: string;
  monthlyIncome: string;
}

export interface LineDef {
  key: string;
  label: string;
  /** Text right of the input ("/ month"); may depend on the other values. */
  unit: string | ((v: Values) => string);
  /** Small second line under the unit ("income", "SHG, informal"). */
  sub?: string;
  /** Per-season / per-year amount: shows its "≈ ₹x/mo" equivalent (÷ 12). */
  per?: 'season' | 'year';
  /** Plain number (acres, days, %): no ₹ prefix, not summed as money. */
  plain?: boolean;
  readOnly?: boolean;
}

export interface CategoryConfig {
  label: string;
  icon: IconName;
  /** Income card on the activity page. */
  card: { title: string; icon: IconName; meta: string };
  incomeLines: LineDef[];
  expenseLines: LineDef[];
  /** Expenses sit in the same card as the income (all but agriculture). */
  expensesOnActivity: boolean;
}

export interface BureauRow {
  person: string;
  lenders: number;
  outstanding: number;
  emi: number;
  dpd: number;
}

export interface ScenarioSeed {
  person: Person;
  activities: Activity[];
  members: Earner[];
  coApplicant: Earner;
  otherIncome: Values;
  household: Values;
  bureau: BureauRow[];
  notInBureau: string;
}

export interface AssessmentInput {
  activities: Activity[];
  members: Earner[];
  coApplicant: Earner;
  /** lookups.income.relations: which relations count. Without it: husband or wife, son, daughter. */
  relations?: { code: string; counted?: boolean }[];
  otherIncome: Values;
  household: Values;
  bureau: BureauRow[];
  notInBureau: string;
  /** Loan amount applied for. */
  applied: number;
}

export interface Assessment {
  netBusiness: number;
  coApplicantIncome: number;
  otherIncome: number;
  householdIncome: number;
  householdExpenses: number;
  existingEmi: number;
  surplus: number;
  annualIncome: number;
  /** Yearly household income limit. */
  incomeCap: number;
  incomeOk: boolean;
  newEmi: number;
  obligationPct: number;
  /** All EMIs as a share of the household income, at most. */
  obligationCap: number;
  obligationOk: boolean;
  maxEmi: number;
  /** What limits the EMI: half the surplus, or the 50 % obligation cap. */
  maxEmiBasis: 'surplus' | 'cap';
  eligibleLoan: number;
  /** The server's note when OTP e-KYC lowers the amount (17, 18). */
  eligibleNote?: string | null;
  eligibleEmi: number;
  eligibleObligationPct: number;
  withinEligible: boolean;
  lenders: number;
  mfiDebt: number;
  maxDpd: number;
  guardrailsOk: boolean;
}
