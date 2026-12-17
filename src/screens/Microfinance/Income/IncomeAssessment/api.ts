/**
 * The income form <-> the agent API (17 GET /income, 18 PUT /income).
 * The form keeps its own line keys ("kharif", "dailySales"); the server takes lookup codes, a period and timesPerYear.
 */
import { BureauSummary, IncomeActivity, IncomeAssessment, IncomeBody, IncomeCategory, IncomeLine, IncomePeriod, IncomeResult } from '../../../../reduxSaga/TypeRequest/loanTypes';
import { CATEGORIES } from './const';
import { Activity, Assessment, BureauRow, Category, Values } from './types';
import { activityTotals, num } from './utils';

const CATEGORY_NAME: Record<Category, IncomeCategory> = {
  agriculture: 'Agriculture',
  manufacturing: 'Manufacturing',
  trading: 'Trading',
  service: 'Service',
};

/** Form "Activity type" option -> lookups.income.activityTypes code. */
const ACTIVITY_TYPE: Record<string, string> = {
  'Crop + dairy': 'CROP_DAIRY',
  'Crops only': 'CROP',
  'Dairy / livestock': 'DAIRY',
  Tailoring: 'TAILORING',
  Handicrafts: 'HANDICRAFT',
  'Food processing': 'HANDICRAFT',
  'Kirana shop': 'KIRANA',
  'Vegetable vendor': 'KIRANA',
  'Cloth shop': 'KIRANA',
  'Beauty parlour': 'TAILORING',
  'Repair shop': 'TAILORING',
  'Tea stall': 'KIRANA',
};
const DEFAULT_TYPE: Record<Category, string> = { agriculture: 'CROP', manufacturing: 'HANDICRAFT', trading: 'KIRANA', service: 'TAILORING' };

const SEASONALITY: Record<string, string> = {
  '1 crop / yr': 'SEASONAL_1',
  '2 crops / yr': 'SEASONAL_2',
  '3 crops / yr': 'SEASONAL_2',
  Seasonal: 'SEASONAL_1',
};

const PLACE: Record<string, string> = {
  Farm: 'FIELD',
  'At home': 'HOME',
  Workshop: 'SHOP',
  Shop: 'SHOP',
  'Market stall': 'MOBILE',
  Mobile: 'MOBILE',
};

type LineMap = { item: string; period: IncomePeriod; timesPerYear?: number };

/** Plain money lines: form key -> server line. Trading / service sales are built from daily x days below. */
const LINES: Record<Category, Record<string, LineMap>> = {
  agriculture: {
    kharif: { item: 'KHARIF_SALE', period: 'SEASON', timesPerYear: 1 },
    rabi: { item: 'RABI_SALE', period: 'SEASON', timesPerYear: 1 },
    milk: { item: 'MILK_LIVESTOCK', period: 'MONTH' },
    veg: { item: 'VEG_OTHER', period: 'YEAR' },
    seeds: { item: 'SEEDS_FERT', period: 'YEAR' },
    irrigation: { item: 'IRRIGATION', period: 'YEAR' },
    labour: { item: 'HIRED_LABOUR', period: 'YEAR' },
    cattle: { item: 'CATTLE_FEED', period: 'MONTH' },
    lease: { item: 'LAND_LEASE', period: 'YEAR' },
    transport: { item: 'TRANSPORT_MANDI', period: 'YEAR' },
  },
  manufacturing: {
    sales: { item: 'SALES', period: 'MONTH' },
    raw: { item: 'RAW_MATERIAL', period: 'MONTH' },
    wages: { item: 'HIRED_LABOUR', period: 'MONTH' },
    rentPower: { item: 'SHOP_RENT', period: 'MONTH' },
    transport: { item: 'TRANSPORT_MANDI', period: 'MONTH' },
    other: { item: 'RAW_MATERIAL', period: 'MONTH' },
  },
  trading: {
    rent: { item: 'SHOP_RENT', period: 'MONTH' },
    electricity: { item: 'SHOP_RENT', period: 'MONTH' },
    transport: { item: 'TRANSPORT_MANDI', period: 'MONTH' },
    helperWages: { item: 'HIRED_LABOUR', period: 'MONTH' },
    other: { item: 'RAW_MATERIAL', period: 'MONTH' },
  },
  service: {
    consumables: { item: 'RAW_MATERIAL', period: 'MONTH' },
    rent: { item: 'SHOP_RENT', period: 'MONTH' },
    maintenance: { item: 'SHOP_RENT', period: 'YEAR' },
    other: { item: 'RAW_MATERIAL', period: 'MONTH' },
  },
};

export const OTHER_INCOME_CODE: Record<string, string> = {
  spouse: 'SPOUSE_EARNINGS',
  remittance: 'REMITTANCE',
  pension: 'PENSION_SCHEMES',
  rental: 'RENTAL_OTHER',
};

export const HOUSEHOLD_CODE: Record<string, string> = {
  food: 'FOOD',
  education: 'EDUCATION',
  health: 'HEALTH',
  rentUtilities: 'RENT_UTILITIES',
  transport: 'TRANSPORT',
  festivals: 'FESTIVALS',
  other: 'OTHER_EXP',
  insurance: 'INSURANCE_SAVINGS',
};

const int = (s: string | undefined, min: number, max: number) => {
  const n = Math.round(num(s));
  return n ? Math.min(max, Math.max(min, n)) : undefined;
};

/** Same item and period added up: the form can have two keys on one code (rent + electricity -> SHOP_RENT). */
const merge = (lines: IncomeLine[]) =>
  lines.reduce<IncomeLine[]>((out, l) => {
    const same = out.find(o => o.item === l.item && o.period === l.period && o.timesPerYear === l.timesPerYear && o.marginPct === l.marginPct);
    if (same) same.amount += l.amount;
    else out.push({ ...l });
    return out;
  }, []);

const activityToApi = (a: Activity): IncomeActivity => {
  const v = a.values;
  const lines: IncomeLine[] = Object.entries(LINES[a.category])
    .map(([key, m]) => ({ item: m.item, amount: num(v[key]), period: m.period, ...(m.timesPerYear ? { timesPerYear: m.timesPerYear } : {}) }))
    .filter(l => l.amount > 0);
  // Daily sales: working days in the form are per month, the server wants them per year.
  const days = Math.min(366, Math.round(num(v.workingDays) * 12));
  if (a.category === 'trading' && num(v.dailySales) > 0) {
    lines.unshift({ item: 'SALES', amount: num(v.dailySales), period: 'DAY', timesPerYear: days || 312, marginPct: num(v.margin) || undefined });
  }
  if (a.category === 'service' && num(v.dailyEarnings) > 0) {
    lines.unshift({ item: 'SALES', amount: num(v.dailyEarnings), period: 'DAY', timesPerYear: days || 288 });
  }
  const land = num(v.land);
  return {
    category: CATEGORY_NAME[a.category],
    activityType: ACTIVITY_TYPE[a.details.type] ?? DEFAULT_TYPE[a.category],
    yearsInActivity: int(a.details.years, 0, 60),
    placeOfBusiness: PLACE[a.details.place] ?? 'HOME',
    workers: int(a.details.workers, 1, 50) ?? 1,
    seasonality: SEASONALITY[a.details.seasonality] ?? 'STEADY',
    ...(a.category === 'agriculture' && land >= 0.1 ? { landAcres: Math.min(50, land) } : {}),
    lines: merge(lines),
  };
};

const codes = (values: Values, map: Record<string, string>) =>
  Object.fromEntries(Object.entries(map).map(([key, code]) => [code, num(values[key])]).filter(([, n]) => (n as number) > 0));

/** 18 body from the form. */
export const toIncomeBody = (activities: Activity[], otherIncome: Values, household: Values, notInBureau: string): IncomeBody => ({
  activities: activities.map(activityToApi),
  otherIncome: codes(otherIncome, OTHER_INCOME_CODE),
  householdExpenses: codes(household, HOUSEHOLD_CODE),
  declaredOtherEmi: num(notInBureau),
});

const back = (map: Record<string, string>, saved: Record<string, number> | undefined): Values =>
  Object.fromEntries(Object.entries(map).map(([key, code]) => [key, String(saved?.[code] ?? 0)]));

const categoryOf = (name: string): Category =>
  (Object.keys(CATEGORY_NAME) as Category[]).find(c => CATEGORY_NAME[c] === name) ?? 'agriculture';

/** The saved assessment (17) back into the form. Lossy where two form keys share a code: the first key gets it. */
export const fromIncomeAssessment = (saved: IncomeAssessment) => {
  const activities: Activity[] = saved.activities.map((a, i) => {
    const category = categoryOf(a.category);
    const d = CATEGORIES[category].defaults;
    const values: Values = Object.fromEntries(Object.keys(d.values).map(k => [k, '0']));
    const used = new Set<string>();
    a.lines.forEach(l => {
      if (l.item === 'SALES' && l.period === 'DAY') {
        values[category === 'trading' ? 'dailySales' : 'dailyEarnings'] = String(l.amount);
        if (l.timesPerYear) values.workingDays = String(Math.round(l.timesPerYear / 12));
        if (l.marginPct) values.margin = String(l.marginPct);
        return;
      }
      const key = Object.entries(LINES[category]).find(([k, m]) => !used.has(k) && m.item === l.item && m.period === (l.period ?? 'MONTH'))?.[0];
      if (key) {
        used.add(key);
        values[key] = String(l.amount);
      }
    });
    if (a.landAcres) values.land = String(a.landAcres);
    const typeLabel = Object.entries(ACTIVITY_TYPE).find(([label, code]) => code === a.activityType && CATEGORIES[category].options.type.includes(label))?.[0];
    return {
      id: i + 1,
      category,
      // The server keeps no business photo: an assessment saved before counts as photographed.
      photo: true,
      details: {
        ...d.details,
        type: typeLabel ?? d.details.type,
        years: a.yearsInActivity != null ? String(a.yearsInActivity) : d.details.years,
        workers: a.workers != null ? String(a.workers) : d.details.workers,
      },
      values,
    };
  });
  return {
    activities,
    otherIncome: back(OTHER_INCOME_CODE, saved.otherIncome),
    household: back(HOUSEHOLD_CODE, saved.householdExpenses),
    notInBureau: String(saved.declaredOtherEmi ?? 0),
  };
};

/** Bureau of 17 as the form's table row. */
export const bureauRows = (bureau: BureauSummary | null | undefined): BureauRow[] => [
  {
    person: 'Borrower',
    lenders: bureau?.activeLenders ?? 0,
    outstanding: bureau?.outstanding ?? 0,
    emi: bureau?.monthlyObligation ?? 0,
    dpd: bureau?.maxDpd24m ?? 0,
  },
];

/**
 * The result page from the server's result (18): the server decides, the form's own maths only fills
 * the figures the server does not send. No loan amount is applied for yet: the application comes next.
 */
export const fromServerResult = (res: IncomeResult, local: Assessment, activities: Activity[]): Assessment => ({
  ...local,
  netBusiness: res.netBusinessIncome ?? activities.reduce((t, a) => t + activityTotals(a).net, 0),
  otherIncome: res.otherHouseholdIncome ?? local.otherIncome,
  householdIncome: res.householdIncomeMonthly,
  householdExpenses: res.householdExpenses ?? local.householdExpenses,
  existingEmi: (res.existingObligationMonthly ?? 0) + (res.declaredOtherEmi ?? 0),
  surplus: res.monthlySurplus,
  annualIncome: res.annualHouseholdIncome ?? res.householdIncomeMonthly * 12,
  incomeOk: res.incomeCapOk ?? true,
  newEmi: 0,
  obligationPct: res.obligationRatioPercent ?? local.obligationPct,
  obligationOk: res.obligationCapOk ?? true,
  maxEmi: res.maxAffordableInstalment,
  eligibleLoan: res.eligibleLoanAmount,
  withinEligible: true,
});
