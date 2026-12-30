/**
 * The income form <-> the agent API (17 GET /income, 18 PUT /income).
 * Business lines keep the form's own keys ("kharif", "dailySales"); the server takes lookup codes, a period and timesPerYear.
 * Other income, household expenses and the business details are lookup codes already.
 */
import { FieldRules, visibleBody } from '../../../../reduxSaga/Helper/common/fieldHelper';
import { relationLabel as codeLabel } from '../../../../reduxSaga/Helper/loan/loanHelper';
import { IncomeLookups, LookupOption } from '../../../../reduxSaga/TypeRequest/master/masterTypes';
import {
  BureauSummary, IncomeActivity, IncomeAssessment, IncomeBody, IncomeCategory, IncomeEarner, IncomeLine, IncomePeriod, IncomeResult,
} from '../../../../reduxSaga/TypeRequest/loan';
import { BLANK_DETAILS, BLANK_EARNER, CATEGORIES, CHILDREN } from './const';
import { Activity, Assessment, BureauRow, Category, DetailKey, Earner, LineDef, Values } from './types';
import { activeMonths, activityTotals, num } from './utils';

export { earnerCounts } from './utils';

const CATEGORY_NAME: Record<Category, IncomeCategory> = {
  agriculture: 'Agriculture',
  manufacturing: 'Manufacturing',
  trading: 'Trading',
  service: 'Service',
  salary: 'Salary',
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
  salary: { salary: { item: 'SALARY', period: 'MONTH' } },
};

/** Income items (the rest are expenses) when the lookups have not arrived. */
const INCOME_ITEMS = ['KHARIF_SALE', 'RABI_SALE', 'MILK_LIVESTOCK', 'VEG_OTHER', 'SALES'];
const MAPPED = new Set(['SALES', ...Object.values(LINES).flatMap(m => Object.values(m).map(l => l.item))]);

/** A code the form has no line for, as one monthly line: "in:HONEY". */
const extraKey = (item: string, lookups: IncomeLookups) =>
  `${(lookups.businessIncome.length ? lookups.businessIncome.some(o => o.code === item) : INCOME_ITEMS.includes(item)) ? 'in' : 'ex'}:${item}`;

const labelOf = (list: LookupOption[], code: string) => list.find(o => o.code === code)?.label ?? codeLabel(code);

/** The form's lines of one activity plus a line for every code it has none for: new on the panel, or saved another way. */
export const linesOf = (a: Activity, lookups: IncomeLookups): { income: LineDef[]; expenses: LineDef[] } => {
  const more = (kind: 'in' | 'ex', list: LookupOption[]): LineDef[] => {
    const keys = [...list.filter(o => !MAPPED.has(o.code)).map(o => `${kind}:${o.code}`), ...Object.keys(a.values).filter(k => k.startsWith(`${kind}:`))];
    return [...new Set(keys)].map(key => ({ key, label: labelOf(list, key.slice(3)), unit: '/ month' }));
  };
  const cfg = CATEGORIES[a.category];
  // A salary is its one line.
  if (a.category === 'salary') return { income: cfg.incomeLines, expenses: [] };
  return { income: [...cfg.incomeLines, ...more('in', lookups.businessIncome)], expenses: [...cfg.expenseLines, ...more('ex', lookups.businessExpenses)] };
};

/** Monthly lines of a code list (other income, household expenses); a saved code no longer on the list stays. */
export const codeLines = (list: LookupOption[], values: Values): LineDef[] =>
  [...new Set([...list.map(o => o.code), ...Object.keys(values)])].map(code => ({ key: code, label: labelOf(list, code), unit: '/ month' }));

const int = (s: string, min: number, max: number) => (s.trim() && num(s) >= min ? Math.min(max, Math.round(num(s))) : undefined);

/** Same item and period added up: the form can have two keys on one code (rent + electricity -> SHOP_RENT). */
const merge = (lines: IncomeLine[]) =>
  lines.reduce<IncomeLine[]>((out, l) => {
    const same = out.find(o => o.item === l.item && o.period === l.period && o.timesPerYear === l.timesPerYear && o.marginPct === l.marginPct);
    if (same) same.amount += l.amount;
    else out.push({ ...l });
    return out;
  }, []);

const activityToApi = (a: Activity, rules: FieldRules): IncomeActivity => {
  const v = a.values;
  if (a.category === 'salary') {
    const years = int(a.details.years, 0, 60);
    return {
      category: 'Salary',
      employerName: a.details.employer.trim(),
      jobTitle: a.details.job.trim(),
      ...(years !== undefined ? { yearsInActivity: years } : {}),
      lines: [{ item: 'SALARY', amount: num(v.salary) }],
    };
  }
  const lines: IncomeLine[] = [
    ...Object.entries(LINES[a.category]).map(([key, m]) => ({ item: m.item, amount: num(v[key]), period: m.period, ...(m.timesPerYear ? { timesPerYear: m.timesPerYear } : {}) })),
    ...Object.keys(v).filter(k => /^(in|ex):/.test(k)).map(k => ({ item: k.slice(3), amount: num(v[k]), period: 'MONTH' as IncomePeriod })),
  ].filter(l => l.amount > 0);
  // Daily sales: working days in the form are per active month, the server wants them per year.
  const months = activeMonths(a);
  const days = Math.min(366, Math.round(num(v.workingDays) * months));
  if (a.category === 'trading' && num(v.dailySales) > 0) {
    lines.unshift({ item: 'SALES', amount: num(v.dailySales), period: 'DAY', timesPerYear: days, marginPct: num(v.margin) || undefined });
  }
  if (a.category === 'service' && num(v.dailyEarnings) > 0) {
    lines.unshift({ item: 'SALES', amount: num(v.dailyEarnings), period: 'DAY', timesPerYear: days });
  }
  const land = num(v.land);
  return {
    category: CATEGORY_NAME[a.category],
    activityType: a.details.type,
    ...visibleBody(
      { yearsInActivity: int(a.details.years, 0, 60), placeOfBusiness: a.details.place, workers: int(a.details.workers, 1, 50), seasonality: a.details.seasonality },
      rules,
    ),
    ...(a.category === 'agriculture' && land >= 0.1 ? { landAcres: Math.min(50, land) } : {}),
    ...(months < 12 ? { activeMonthsPerYear: months } : {}),
    lines: merge(lines),
  };
};

const amounts = (values: Values) => Object.fromEntries(Object.entries(values).map(([code, v]) => [code, num(v)] as const).filter(([, n]) => n > 0));

// ---------- other earners and the co-applicant ----------

/** Nothing typed: there is no co-applicant. */
export const isBlankEarner = (e: Earner) => !e.name.trim() && !e.relation && !e.incomeType && !e.occupation && !num(e.monthlyIncome);

/** What is still missing of an earner, by field; empty = complete. */
export const earnerProblems = (e: Earner): Record<string, string> => ({
  ...(e.name.trim().length < 2 ? { name: 'Enter the name' } : {}),
  ...(!e.relation ? { relation: 'Choose the relation' } : {}),
  ...(CHILDREN.includes(e.relation) && !e.unmarried ? { unmarried: 'Say if married or unmarried' } : {}),
  ...(!e.incomeType ? { incomeType: 'Choose salary or business' } : {}),
  ...(!e.occupation ? { occupation: 'Choose the work' } : {}),
  ...(num(e.monthlyIncome) <= 0 ? { monthlyIncome: 'Enter the monthly income' } : {}),
});

const earnerToApi = (e: Earner): IncomeEarner => ({
  name: e.name.trim(),
  relation: e.relation,
  ...(CHILDREN.includes(e.relation) ? { unmarried: e.unmarried === 'yes' } : {}),
  incomeType: e.incomeType as IncomeEarner['incomeType'],
  occupation: e.occupation,
  monthlyIncome: num(e.monthlyIncome),
});

const earnerBack = (e: IncomeEarner, id: number): Earner => ({
  id,
  name: e.name,
  relation: e.relation,
  unmarried: e.unmarried == null ? '' : e.unmarried ? 'yes' : 'no',
  incomeType: e.incomeType,
  occupation: e.occupation,
  monthlyIncome: String(e.monthlyIncome ?? ''),
});

/** Everything the agent fills on the three form steps. */
export interface IncomeForm {
  activities: Activity[];
  members: Earner[];
  coApplicant: Earner;
  otherIncome: Values;
  household: Values;
  notInBureau: string;
}

/** 18 body from the form: blank amounts, blank optional details and hidden ones are left out; no earners, no co-applicant = no key. */
export const toIncomeBody = (f: IncomeForm, rules: FieldRules): IncomeBody => ({
  activities: f.activities.map(a => activityToApi(a, rules)),
  ...(f.members.length ? { members: f.members.map(earnerToApi) } : {}),
  ...(isBlankEarner(f.coApplicant) || !rules.shown('coIncome') ? {} : { coApplicant: earnerToApi(f.coApplicant) }),
  otherIncome: amounts(f.otherIncome),
  householdExpenses: amounts(f.household),
  declaredOtherEmi: num(f.notInBureau),
});

const DETAIL_OF: Record<string, DetailKey> = { employerName: 'employer', jobTitle: 'job', activityType: 'type', placeOfBusiness: 'place', yearsInActivity: 'years', workers: 'workers', seasonality: 'seasonality', activeMonthsPerYear: 'months' };

/**
 * 18 VALIDATION `fields` (flat keys) -> the form: which activity, and the message under its line or detail.
 * "activities.0.lines.2.amount" counts the lines of the body that was sent.
 */
export const incomeFieldErrors = (fields: Record<string, string>, body: IncomeBody, activities: Activity[]) => {
  const out = { activities: {} as Record<number, Record<string, string>>, codes: {} as Record<string, string>, people: {} as Record<string, string> };
  Object.entries(fields).forEach(([field, message]) => {
    const [group, at, name, line] = field.split('.');
    // "members.0.unmarried", "coApplicant.name": under that person's input.
    if (group === 'members' || group === 'coApplicant') {
      out.people[field] = message;
      return;
    }
    if (group !== 'activities') {
      if (at) out.codes[at] = message;
      return;
    }
    const a = activities[Number(at)];
    const item = line !== undefined ? body.activities[Number(at)]?.lines[Number(line)] : undefined;
    if (!a) return;
    const key = item
      ? a.category === 'salary' ? 'salary'
      : item.item === 'SALES' && item.period === 'DAY'
        ? a.category === 'trading' ? 'dailySales' : 'dailyEarnings'
        : Object.entries(LINES[a.category]).find(([k, m]) => m.item === item.item && m.period === item.period && num(a.values[k]) > 0)?.[0] ??
          Object.keys(a.values).find(k => k.slice(3) === item.item)
      : DETAIL_OF[name];
    if (key) out.activities[a.id] = { ...out.activities[a.id], [key]: message };
  });
  return out;
};

const back = (saved: Record<string, number> | undefined): Values => Object.fromEntries(Object.entries(saved ?? {}).map(([code, n]) => [code, String(n)]));

const categoryOf = (name: string): Category =>
  (Object.keys(CATEGORY_NAME) as Category[]).find(c => CATEGORY_NAME[c] === name) ?? 'agriculture';

const PER_YEAR: Record<IncomePeriod, number> = { DAY: 312, WEEK: 52, MONTH: 12, SEASON: 1, YEAR: 1 };

/** The saved assessment (17) back into the form. Two form keys on one code: the first gets the sum, so the totals stay. */
export const fromIncomeAssessment = (saved: IncomeAssessment, lookups: IncomeLookups): IncomeForm => {
  const activities: Activity[] = saved.activities.map((a, i) => {
    const category = categoryOf(a.category);
    const values: Values = {};
    a.lines.forEach((l: IncomeLine & { monthly?: number }) => {
      const period = l.period ?? 'MONTH';
      if (l.item === 'SALES' && period === 'DAY' && (category === 'trading' || category === 'service')) {
        values[category === 'trading' ? 'dailySales' : 'dailyEarnings'] = String(l.amount);
        if (l.timesPerYear) values.workingDays = String(Math.round(l.timesPerYear / (a.activeMonthsPerYear || 12)));
        if (category === 'trading') values.margin = String(l.marginPct ?? 100);
        return;
      }
      const [key, m] = Object.entries(LINES[category]).find(([k, x]) => !(k in values) && x.item === l.item && x.period === period) ?? [];
      // The server sends a salary back with timesPerYear 12: the amount is the month's already.
      if (key && category === 'salary') values[key] = String(l.amount);
      else if (key && m) values[key] = String(Math.round((l.amount * (l.timesPerYear ?? 1)) / (m.timesPerYear ?? l.timesPerYear ?? 1)));
      // No such line in this form (another period, or a code new on the panel): kept as its monthly figure.
      else {
        const monthly = l.monthly ?? (l.amount * (l.timesPerYear ?? PER_YEAR[period]) * (l.marginPct ?? 100)) / 1200;
        const extra = extraKey(l.item, lookups);
        values[extra] = String(num(values[extra]) + Math.round(monthly));
      }
    });
    if (a.landAcres) values.land = String(a.landAcres);
    return {
      id: i + 1,
      category,
      details: {
        type: category === 'salary' ? '' : a.activityType ?? '',
        employer: a.employerName ?? '',
        job: a.jobTitle ?? '',
        place: a.placeOfBusiness ?? '',
        seasonality: a.seasonality ?? '',
        years: a.yearsInActivity != null ? String(a.yearsInActivity) : '',
        workers: a.workers != null ? String(a.workers) : '',
        months: a.activeMonthsPerYear && a.activeMonthsPerYear !== 12 ? String(a.activeMonthsPerYear) : '',
      },
      values,
    };
  });
  return {
    activities,
    members: (saved.members ?? []).map((m, i) => earnerBack(m, i + 1)),
    coApplicant: saved.coApplicant ? earnerBack(saved.coApplicant, 0) : BLANK_EARNER,
    otherIncome: back(saved.otherIncome),
    household: back(saved.householdExpenses),
    notInBureau: String(saved.declaredOtherEmi || ''),
  };
};

/** A new customer's form: one blank activity. */
export const blankForm = (): IncomeForm => ({
  activities: [{ id: 1, category: 'agriculture', details: BLANK_DETAILS, values: {} } as Activity],
  members: [],
  coApplicant: BLANK_EARNER,
  otherIncome: {} as Values,
  household: {} as Values,
  notInBureau: '',
});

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
  coApplicantIncome: res.coApplicantIncome ?? local.coApplicantIncome,
  otherIncome: res.otherHouseholdIncome ?? local.otherIncome,
  householdIncome: res.householdIncomeMonthly,
  householdExpenses: res.householdExpenses ?? local.householdExpenses,
  existingEmi: (res.existingObligationMonthly ?? 0) + (res.declaredOtherEmi ?? 0),
  surplus: res.monthlySurplus,
  annualIncome: res.annualHouseholdIncome ?? res.householdIncomeMonthly * 12,
  incomeCap: res.incomeCap ?? local.incomeCap,
  incomeOk: res.incomeCapOk ?? true,
  newEmi: 0,
  obligationPct: res.obligationRatioPercent ?? local.obligationPct,
  obligationCap: res.obligationCapPercent ?? local.obligationCap,
  obligationOk: res.obligationCapOk ?? true,
  maxEmi: res.maxAffordableInstalment,
  eligibleLoan: res.eligibleLoanAmount,
  eligibleNote: res.eligibleNote ?? null,
  withinEligible: true,
});
