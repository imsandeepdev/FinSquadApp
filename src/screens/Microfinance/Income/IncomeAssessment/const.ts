import { formatINR } from '../../../../utils/format';
import { PEOPLE } from '../../mock';
import { Activity, BureauRow, Category, CategoryConfig, DetailKey, LineDef, Scenario, ScenarioSeed, Section } from './types';

/** RBI microfinance rules (2022) and the product guardrails shown on the result. */
export const INCOME_CAP = 300000; // household income per year
export const OBLIGATION_CAP = 50; // all EMIs as % of household income
export const MAX_LENDERS = 3;
export const MFI_DEBT_CAP = 200000;
export const MAX_DPD = 30;
/** The annual-income meter is drawn on ₹4,00,000 so the ₹3,00,000 cap marker sits at 75 %. */
export const METER_SCALE = 400000;
export const MAX_ACTIVITIES = 3;
/** Pricing of the demo loan (reducing balance), used for the EMI of any amount. */
export const LOAN_TENURE_MONTHS = 24;
export const LOAN_ROI_PERCENT = 24;

export const SECTIONS: Section[] = ['activity', 'expenses', 'household', 'result'];
export const PART_LABELS = ['Business', 'Expenses', 'Household', 'Result'];
export const NEXT_LABEL: Record<Exclude<Section, 'result'>, string> = {
  activity: 'Next: Expenses',
  expenses: 'Next: Household',
  household: 'See result',
};
/** What the officer does on each part, in plain words (NextStepCard). */
export const STEP_CARD: Record<Exclude<Section, 'result'>, { title: string; description: string; leadsTo: string }> = {
  activity: { title: 'Tell us how she earns', description: 'Add every activity, with its income and a business photo.', leadsTo: 'Expenses · business costs, other income' },
  expenses: { title: 'What does the business spend?', description: 'Costs of each activity, and any other income at home.', leadsTo: 'Household · home costs and loans' },
  household: { title: 'What does the household spend and owe?', description: 'Monthly home costs, and loans from other lenders.', leadsTo: 'Result · is she eligible?' },
};

export const CATEGORY_ORDER: Category[] = ['agriculture', 'manufacturing', 'trading', 'service'];

export const DETAIL_FIELDS: Record<DetailKey, { label: string; kind: 'select' | 'text' | 'number'; flex?: number }> = {
  type: { label: 'Activity type', kind: 'select' },
  seasonality: { label: 'Seasonality', kind: 'select' },
  product: { label: 'Product made', kind: 'text' },
  years: { label: 'Years', kind: 'number' },
  workers: { label: 'Workers', kind: 'number' },
  place: { label: 'Place', kind: 'select', flex: 1.3 },
};

const line = (key: string, label: string, unit: LineDef['unit'], extra: Partial<LineDef> = {}): LineDef => ({ key, label, unit, ...extra });

export const CATEGORIES: Record<Category, CategoryConfig> = {
  agriculture: {
    label: 'Agriculture',
    icon: 'sprout',
    card: { title: 'Farm income', icon: 'sprout', meta: 'Monthly average' },
    rows: [['type', 'seasonality'], ['years', 'workers', 'place']],
    options: {
      type: ['Crop + dairy', 'Crops only', 'Dairy / livestock', 'Other'],
      seasonality: ['1 crop / yr', '2 crops / yr', '3 crops / yr'],
      place: ['Farm', 'At home'],
    },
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
    defaults: {
      details: { type: 'Crop + dairy', seasonality: '2 crops / yr', product: '', years: '3', workers: '2', place: 'Farm' },
      values: { land: '0.5', kharif: '18000', rabi: '15000', milk: '6000', veg: '6000', seeds: '12000', irrigation: '6000', labour: '6000', cattle: '2500', lease: '0', transport: '1200' },
    },
  },
  manufacturing: {
    label: 'Manufacturing',
    icon: 'briefcase',
    card: { title: 'Sales & expenses', icon: 'store', meta: '₹ / month' },
    rows: [['type', 'product'], ['seasonality'], ['place', 'years', 'workers']],
    options: {
      type: ['Tailoring', 'Handicrafts', 'Food processing', 'Other'],
      seasonality: ['Regular (all year)', 'Seasonal'],
      place: ['At home', 'Workshop', 'Shop'],
    },
    incomeLines: [line('sales', 'Sales', '/ month', { sub: 'income' })],
    expenseLines: [
      line('raw', 'Raw material', '/ month'),
      line('wages', 'Wages', '/ month'),
      line('rentPower', 'Rent & power', '/ month'),
      line('transport', 'Transport', '/ month'),
      line('other', 'Other', '/ month'),
    ],
    expensesOnActivity: true,
    defaults: {
      details: { type: 'Tailoring', seasonality: 'Regular (all year)', product: 'Suits & blouses', years: '6', workers: '2', place: 'At home' },
      values: { sales: '14000', raw: '5200', wages: '0', rentPower: '600', transport: '400', other: '300' },
    },
  },
  trading: {
    label: 'Trading',
    icon: 'store',
    card: { title: 'Sales & expenses', icon: 'store', meta: 'daily × days × margin' },
    rows: [['type', 'seasonality'], ['place', 'years', 'workers']],
    options: {
      type: ['Kirana shop', 'Vegetable vendor', 'Cloth shop', 'Other'],
      seasonality: ['Regular', 'Seasonal'],
      place: ['Shop', 'At home', 'Market stall'],
    },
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
    defaults: {
      details: { type: 'Kirana shop', seasonality: 'Regular', product: '', years: '4', workers: '1', place: 'Shop' },
      values: { dailySales: '2400', workingDays: '26', margin: '12', rent: '0', electricity: '300', transport: '600', helperWages: '0', other: '200' },
    },
  },
  service: {
    label: 'Service',
    icon: 'user',
    card: { title: 'Earnings & expenses', icon: 'store', meta: 'daily × days' },
    rows: [['type', 'seasonality'], ['place', 'years', 'workers']],
    options: {
      type: ['Beauty parlour', 'Repair shop', 'Tea stall', 'Other'],
      seasonality: ['Regular', 'Seasonal'],
      place: ['Shop', 'At home', 'Mobile'],
    },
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
    defaults: {
      details: { type: 'Beauty parlour', seasonality: 'Regular', product: '', years: '5', workers: '1', place: 'Shop' },
      values: { dailyEarnings: '420', workingDays: '24', consumables: '1800', rent: '800', maintenance: '2400', other: '150' },
    },
  },
};

export const OTHER_INCOME_LINES: LineDef[] = [
  line('spouse', 'Spouse earnings', '/ month'),
  line('remittance', 'Remittance', '/ month'),
  line('pension', 'Pension / schemes', '/ month'),
  line('rental', 'Rental / other', '/ month'),
];

export const HOUSEHOLD_LINES: LineDef[] = [
  line('food', 'Food & groceries', '/ month'),
  line('education', 'Education', '/ month'),
  line('health', 'Health', '/ month'),
  line('rentUtilities', 'Rent & utilities', '/ month'),
  line('transport', 'Transport', '/ month'),
  line('festivals', 'Festivals & social', '/ month'),
  line('other', 'Other', '/ month'),
  line('insurance', 'Insurance / savings', '/ month'),
];

export const NOT_IN_BUREAU_LINE: LineDef = line('notInBureau', 'Loans not in bureau', '/ month', { sub: 'SHG, informal' });

export const BUREAU_DATE = '28 Oct';
const NO_LOANS: BureauRow = { person: 'Co-applicant', lenders: 0, outstanding: 0, emi: 0, dpd: 0 };

const activity = (category: Category, patch: { details?: Partial<Activity['details']>; values?: Activity['values'] } = {}): Activity => {
  const d = CATEGORIES[category].defaults;
  return { id: 1, category, photo: true, details: { ...d.details, ...patch.details }, values: { ...d.values, ...patch.values } };
};

/**
 * Demo households behind the three result mockups (163 / 164 / 165). Every number on the
 * result is computed from these inputs: Sunita = eligible, Savitri = income above the cap,
 * Anita = obligation above 50 %.
 */
export const SCENARIOS: Record<Scenario, ScenarioSeed> = {
  eligible: {
    person: PEOPLE.sunita,
    activities: [activity('agriculture')],
    otherIncome: { spouse: '9000', remittance: '0', pension: '1000', rental: '0' },
    household: { food: '5000', education: '1500', health: '800', rentUtilities: '700', transport: '500', festivals: '500', other: '200', insurance: '0' },
    bureau: [{ person: 'Borrower', lenders: 1, outstanding: 14000, emi: 1200, dpd: 0 }, NO_LOANS],
    notInBureau: '0',
  },
  incomeOverCap: {
    person: PEOPLE.savitri,
    activities: [
      activity('trading', {
        details: { years: '6', workers: '2' },
        values: { dailySales: '6500', workingDays: '26', margin: '15', rent: '5000', electricity: '1200', transport: '1500', helperWages: '1500', other: '150' },
      }),
    ],
    otherIncome: { spouse: '8000', remittance: '0', pension: '0', rental: '3000' },
    household: { food: '7000', education: '2500', health: '1200', rentUtilities: '1500', transport: '1000', festivals: '800', other: '300', insurance: '0' },
    bureau: [{ ...NO_LOANS, person: 'Borrower' }, NO_LOANS],
    notInBureau: '0',
  },
  obligationOverCap: {
    person: PEOPLE.anita,
    activities: [activity('manufacturing', { values: { sales: '11000', raw: '3000', wages: '0', rentPower: '600', transport: '300', other: '300' } })],
    otherIncome: { spouse: '3000', remittance: '0', pension: '0', rental: '0' },
    household: { food: '2000', education: '500', health: '300', rentUtilities: '300', transport: '200', festivals: '100', other: '100', insurance: '0' },
    bureau: [
      { person: 'Borrower', lenders: 1, outstanding: 40000, emi: 2400, dpd: 0 },
      { person: 'Co-applicant', lenders: 1, outstanding: 22000, emi: 1500, dpd: 0 },
    ],
    notInBureau: '0',
  },
};
