import { formatINR } from '../../../../common/utils/format';
import { IncomeLookups } from '../../../../reduxSaga/TypeRequest/master/masterTypes';
import { PEOPLE } from '../../mock';
import { Activity, BureauRow, Category, CategoryConfig, DetailKey, Details, Draft, Earner, LineDef, Scenario, ScenarioSeed, Section } from './types';

/** RBI microfinance rules (2022) for the running figures; the server's result and limits replace them once saved. */
export const INCOME_CAP = 300000; // household income per year
export const OBLIGATION_CAP = 50; // all EMIs as % of household income
export const MAX_LENDERS = 3;
export const MFI_DEBT_CAP = 200000;
export const MAX_DPD = 30;
export const MAX_ACTIVITIES = 3;
/** Pricing of the demo loan (reducing balance), used for the EMI of any amount. */
export const LOAN_TENURE_MONTHS = 24;
export const LOAN_ROI_PERCENT = 24;

/** Most other earners until the lookups bring lookups.income.maxMembers. */
export const MAX_MEMBERS = 5;

export const SECTIONS: Section[] = ['activity', 'coApplicant', 'expenses', 'result'];
export const PART_LABELS = ['Income', 'Co-applicant', 'Expenses', 'Result'];
export const NEXT_LABEL: Record<Exclude<Section, 'result'>, string> = {
  activity: 'Next: Co-applicant',
  coApplicant: 'Next: Expenses',
  expenses: 'Check eligibility',
};
/** What the officer does on each part, in plain words (NextStepCard). */
export const STEP_CARD: Record<Exclude<Section, 'result'>, { title: string; description: string; leadsTo: string }> = {
  activity: { title: 'Tell us how she earns', description: 'Her salary or business, up to three. Then who else earns at home, and any other income.', leadsTo: 'Co-applicant · what the co-applicant earns' },
  coApplicant: { title: 'What does the co-applicant earn?', description: 'Fill it if there is a co-applicant. Leave it empty if there is none.', leadsTo: 'Expenses · business and home costs' },
  expenses: { title: 'What do the business and the household spend?', description: 'Costs of each business, monthly home costs, and loans from other lenders.', leadsTo: 'Result · is she eligible?' },
};

export const CATEGORY_ORDER: Category[] = ['agriculture', 'manufacturing', 'trading', 'service', 'salary'];

/** Business details; `level` is the key in the `fields` of API 17 (type is always required). */
export const DETAIL_FIELDS: Record<DetailKey, { label: string; kind: 'select' | 'number' | 'text'; level?: string; flex?: number; hint?: string }> = {
  type: { label: 'Activity type', kind: 'select' },
  seasonality: { label: 'Seasonality', kind: 'select', level: 'seasonality' },
  place: { label: 'Place', kind: 'select', level: 'placeOfBusiness', flex: 1.3 },
  years: { label: 'Years', kind: 'number', level: 'yearsInActivity' },
  workers: { label: 'Workers', kind: 'number', level: 'workers' },
  months: { label: 'Active months a year', kind: 'number', hint: '1 to 12 · empty = 12. Weekly and monthly amounts count for these months only.' },
  employer: { label: 'Employer', kind: 'text' },
  job: { label: 'Job', kind: 'text', flex: 2 },
};
export const DETAIL_ROWS: DetailKey[][] = [['type', 'seasonality'], ['place', 'years', 'workers'], ['months']];
/** A salary has no activity type: where she works, as what, for how long. */
export const SALARY_ROWS: DetailKey[][] = [['employer'], ['job', 'years']];
export const BLANK_DETAILS: Details = { type: '', seasonality: '', place: '', years: '', workers: '', months: '', employer: '', job: '' };
export const BLANK_EARNER: Earner = { id: 0, name: '', relation: '', unmarried: '', incomeType: '', occupation: '', monthlyIncome: '' };
export const INCOME_TYPES = [{ label: 'Salary', value: 'SALARY' }, { label: 'Business', value: 'BUSINESS' }];
/** Asked whether unmarried: only then the income counts. */
export const CHILDREN = ['SON', 'DAUGHTER'];

const option = (code: string, label: string) => ({ code, label, labelHi: null });
/** Used until the lookups (API 3) bring the server's lists. */
export const INCOME_LOOKUPS: IncomeLookups = {
  categories: ['Agriculture', 'Manufacturing', 'Trading', 'Service'],
  activityTypes: [
    option('CROP_DAIRY', 'Crop farming + dairy'), option('CROP', 'Crop farming'), option('DAIRY', 'Dairy'), option('GOATERY', 'Goatery'),
    option('HANDICRAFT', 'Handicraft / manufacturing'), option('KIRANA', 'Kirana / trading'), option('TAILORING', 'Tailoring / service'),
  ],
  placesOfBusiness: [option('HOME', 'At home'), option('SHOP', 'Own shop'), option('RENTED', 'Rented shop'), option('FIELD', 'Farm / field'), option('MOBILE', 'Mobile / hawker')],
  seasonality: [option('STEADY', 'Steady through the year'), option('SEASONAL_2', 'Seasonal (2 crops / yr)'), option('SEASONAL_1', 'Seasonal (1 crop / yr)'), option('FESTIVAL', 'Festival peaks')],
  businessIncome: [],
  businessExpenses: [],
  relations: [
    { code: 'SPOUSE', label: 'Husband / wife', counted: true }, { code: 'SON', label: 'Son', counted: true }, { code: 'DAUGHTER', label: 'Daughter', counted: true },
    { code: 'FATHER', label: 'Father', counted: false }, { code: 'MOTHER', label: 'Mother', counted: false }, { code: 'OTHER', label: 'Other', counted: false },
  ],
  maxMembers: MAX_MEMBERS,
  otherIncome: [option('REMITTANCE', 'Remittance from family'), option('PENSION_SCHEMES', 'Pension / govt. schemes'), option('RENTAL_OTHER', 'Rental / other income')],
  householdExpenses: [
    option('FOOD', 'Food & groceries'), option('EDUCATION', 'Education'), option('HEALTH', 'Health'), option('RENT_UTILITIES', 'Rent & utilities'),
    option('TRANSPORT', 'Transport'), option('FESTIVALS', 'Festivals & social'), option('OTHER_EXP', 'Other'), option('INSURANCE_SAVINGS', 'Insurance / savings'),
  ],
  periods: ['DAY', 'WEEK', 'MONTH', 'SEASON', 'YEAR'],
};

const line = (key: string, label: string, unit: LineDef['unit'], extra: Partial<LineDef> = {}): LineDef => ({ key, label, unit, ...extra });

export const CATEGORIES: Record<Category, CategoryConfig> = {
  agriculture: {
    label: 'Agriculture',
    icon: 'sprout',
    card: { title: 'Farm income', icon: 'sprout', meta: 'Monthly average' },
    incomeLines: [
      line('land', 'Land cultivated', 'acres · own', { plain: true }),
      line('kharif', 'Kharif crop sale', '/ season', { per: 'season' }),
      line('rabi', 'Rabi crop sale', '/ season', { per: 'season' }),
      line('milk', 'Milk / livestock', '/ month'),
      line('veg', 'Vegetables & other', '/ year', { per: 'year' }),
    ],
    expenseLines: [
      line('seeds', 'Seeds & fertiliser', '/ year', { per: 'year' }),
      line('irrigation', 'Irrigation & diesel', '/ year', { per: 'year' }),
      line('labour', 'Hired labour', '/ year', { per: 'year' }),
      line('cattle', 'Cattle feed & vet', '/ month'),
      line('lease', 'Land lease', '/ year', { per: 'year' }),
      line('transport', 'Transport to mandi', '/ year', { per: 'year' }),
    ],
    expensesOnActivity: false,
  },
  manufacturing: {
    label: 'Manufacturing',
    icon: 'briefcase',
    card: { title: 'Sales & expenses', icon: 'store', meta: '₹ / month' },
    incomeLines: [line('sales', 'Sales', '/ month', { sub: 'income' })],
    expenseLines: [
      line('raw', 'Raw material', '/ month'),
      line('wages', 'Wages', '/ month'),
      line('rentPower', 'Rent & power', '/ month'),
      line('transport', 'Transport', '/ month'),
      line('other', 'Other', '/ month'),
    ],
    expensesOnActivity: true,
  },
  trading: {
    label: 'Trading',
    icon: 'store',
    card: { title: 'Sales & expenses', icon: 'store', meta: 'daily × days × margin' },
    incomeLines: [
      line('dailySales', 'Average daily sales', '/ day'),
      line('workingDays', 'Working days', 'days', { plain: true }),
      line('margin', 'Gross margin', v => `% = ${formatINR(Number(v.gross))}`, { plain: true }),
    ],
    expenseLines: [
      line('rent', 'Shop rent', 'own shop'),
      line('electricity', 'Electricity', '/ month'),
      line('transport', 'Transport', '/ month'),
      line('helperWages', 'Helper wages', '/ month'),
      line('other', 'Other', '/ month'),
    ],
    expensesOnActivity: true,
  },
  service: {
    label: 'Service',
    icon: 'user',
    card: { title: 'Earnings & expenses', icon: 'store', meta: 'daily × days' },
    incomeLines: [
      line('dailyEarnings', 'Average daily earnings', '/ day'),
      line('workingDays', 'Working days', 'days', { plain: true }),
      line('gross', 'Income / month', 'calculated', { readOnly: true }),
    ],
    expenseLines: [
      line('consumables', 'Consumables', '/ month'),
      line('rent', 'Rent', '/ month'),
      line('maintenance', 'Maintenance', '/ year', { per: 'year' }),
      line('other', 'Other', '/ month'),
    ],
    expensesOnActivity: true,
  },
  // 25 Dec 2026: a job. One line, the salary of a month; no costs.
  salary: {
    label: 'Salary',
    icon: 'banknote',
    card: { title: 'Salary', icon: 'banknote', meta: '₹ / month' },
    incomeLines: [line('salary', 'Salary in hand', '/ month')],
    expenseLines: [],
    expensesOnActivity: true,
  },
};

export const NOT_IN_BUREAU_LINE: LineDef = line('notInBureau', 'Loans not in bureau', '/ month', { sub: 'SHG, informal' });

const NO_LOANS: BureauRow = { person: 'Co-applicant', lenders: 0, outstanding: 0, emi: 0, dpd: 0 };

const DEMO: Record<'agriculture' | 'manufacturing' | 'trading', Draft> = {
  agriculture: {
    details: { type: 'CROP_DAIRY', seasonality: 'SEASONAL_2', years: '3', workers: '2', place: 'FIELD', months: '', employer: '', job: '' },
    values: { land: '0.5', kharif: '18000', rabi: '15000', milk: '6000', veg: '6000', seeds: '12000', irrigation: '6000', labour: '6000', cattle: '2500', lease: '0', transport: '1200' },
  },
  manufacturing: {
    details: { type: 'TAILORING', seasonality: 'STEADY', years: '6', workers: '2', place: 'HOME', months: '', employer: '', job: '' },
    values: { sales: '11000', raw: '3000', wages: '0', rentPower: '600', transport: '300', other: '300' },
  },
  trading: {
    details: { type: 'KIRANA', seasonality: 'STEADY', years: '6', workers: '2', place: 'SHOP', months: '', employer: '', job: '' },
    values: { dailySales: '6500', workingDays: '26', margin: '15', rent: '5000', electricity: '1200', transport: '1500', helperWages: '1500', other: '150' },
  },
};
const demoActivity = (category: keyof typeof DEMO): Activity => ({ id: 1, category, ...DEMO[category] });

/**
 * Demo households behind the three result mockups (163 / 164 / 165), opened only with a `scenario` param. Every number on the
 * result is computed from these inputs: Sunita = eligible, Savitri = income above the cap, Anita = obligation above 50 %.
 */
export const SCENARIOS: Record<Scenario, ScenarioSeed> = {
  eligible: {
    person: PEOPLE.sunita,
    activities: [demoActivity('agriculture')],
    members: [],
    coApplicant: { ...BLANK_EARNER, name: 'Husband', relation: 'SPOUSE', incomeType: 'BUSINESS', occupation: 'FARMING', monthlyIncome: '9000' },
    otherIncome: { PENSION_SCHEMES: '1000' },
    household: { FOOD: '5000', EDUCATION: '1500', HEALTH: '800', RENT_UTILITIES: '700', TRANSPORT: '500', FESTIVALS: '500', OTHER_EXP: '200' },
    bureau: [{ person: 'Borrower', lenders: 1, outstanding: 14000, emi: 1200, dpd: 0 }, NO_LOANS],
    notInBureau: '0',
  },
  incomeOverCap: {
    person: PEOPLE.savitri,
    activities: [demoActivity('trading')],
    members: [],
    coApplicant: { ...BLANK_EARNER, name: 'Husband', relation: 'SPOUSE', incomeType: 'BUSINESS', occupation: 'FARMING', monthlyIncome: '8000' },
    otherIncome: { RENTAL_OTHER: '3000' },
    household: { FOOD: '7000', EDUCATION: '2500', HEALTH: '1200', RENT_UTILITIES: '1500', TRANSPORT: '1000', FESTIVALS: '800', OTHER_EXP: '300' },
    bureau: [{ ...NO_LOANS, person: 'Borrower' }, NO_LOANS],
    notInBureau: '0',
  },
  obligationOverCap: {
    person: PEOPLE.anita,
    activities: [demoActivity('manufacturing')],
    members: [],
    coApplicant: { ...BLANK_EARNER, name: 'Husband', relation: 'SPOUSE', incomeType: 'BUSINESS', occupation: 'FARMING', monthlyIncome: '3000' },
    otherIncome: {},
    household: { FOOD: '2000', EDUCATION: '500', HEALTH: '300', RENT_UTILITIES: '300', TRANSPORT: '200', FESTIVALS: '100', OTHER_EXP: '100' },
    bureau: [
      { person: 'Borrower', lenders: 1, outstanding: 40000, emi: 2400, dpd: 0 },
      { person: 'Co-applicant', lenders: 1, outstanding: 22000, emi: 1500, dpd: 0 },
    ],
    notInBureau: '0',
  },
};
