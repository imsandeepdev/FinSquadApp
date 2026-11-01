import type { IconName } from '../../../../components';
import type { Person } from '../../mock';

export type Category = 'agriculture' | 'manufacturing' | 'trading' | 'service';
export type Scenario = 'eligible' | 'incomeOverCap' | 'obligationOverCap';
export type Section = 'activity' | 'expenses' | 'household' | 'result';

/** Raw digits as typed ("18000", "0.5"); amounts are formatted only for display. */
export type Values = Record<string, string>;

export interface Details {
  type: string;
  seasonality: string;
  product: string;
  years: string;
  workers: string;
  place: string;
}
export type DetailKey = keyof Details;

export interface Activity {
  id: number;
  category: Category;
  details: Details;
  values: Values;
  /** Geo-tagged business photo taken. */
  photo: boolean;
}
export type Draft = Pick<Activity, 'details' | 'values'>;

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
  /** Rows of Business details fields. */
  rows: DetailKey[][];
  options: { type: string[]; seasonality: string[]; place: string[] };
  incomeLines: LineDef[];
  expenseLines: LineDef[];
  /** Expenses sit in the same card as the income (all but agriculture). */
  expensesOnActivity: boolean;
  defaults: Draft;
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
  otherIncome: Values;
  household: Values;
  bureau: BureauRow[];
  notInBureau: string;
}

export interface AssessmentInput {
  activities: Activity[];
  otherIncome: Values;
  household: Values;
  bureau: BureauRow[];
  notInBureau: string;
  /** Loan amount applied for. */
  applied: number;
}

export interface Assessment {
  netBusiness: number;
  otherIncome: number;
  householdIncome: number;
  householdExpenses: number;
  existingEmi: number;
  surplus: number;
  annualIncome: number;
  incomeOk: boolean;
  newEmi: number;
  obligationPct: number;
  obligationOk: boolean;
  maxEmi: number;
  /** What limits the EMI: half the surplus, or the 50 % obligation cap. */
  maxEmiBasis: 'surplus' | 'cap';
  eligibleLoan: number;
  eligibleEmi: number;
  eligibleObligationPct: number;
  withinEligible: boolean;
  lenders: number;
  mfiDebt: number;
  maxDpd: number;
  guardrailsOk: boolean;
}
