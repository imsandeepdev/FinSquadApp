import { CATEGORIES, CHILDREN, INCOME_CAP, LOAN_ROI_PERCENT, LOAN_TENURE_MONTHS, MAX_DPD, MAX_LENDERS, MFI_DEBT_CAP, OBLIGATION_CAP } from './const';
import { Activity, Assessment, AssessmentInput, Category, Earner, LineDef, Values } from './types';

export const num = (s?: string) => parseFloat(s ?? '') || 0;

/** Monthly value of a line: per-season and per-year amounts are averaged over 12 months. */
export const monthly = (l: LineDef, v: Values) => num(v[l.key]) / (l.per ? 12 : 1);

/** `share`: the part of the year the activity runs; it counts for weekly and monthly amounts, not for a season's or a year's. */
export const sumLines = (lines: LineDef[], v: Values, share = 1) => Math.round(lines.reduce((t, l) => t + monthly(l, v) * (l.per ? 1 : share), 0));

/** Active months a year, 12 when left empty. */
export const activeMonths = (a: Activity) => Math.min(12, Math.max(1, Math.round(num(a.details.months)) || 12));

/** Values that are all monthly amounts (other income, household expenses: keyed by lookup code). */
export const sumValues = (v: Values) => Math.round(Object.values(v).reduce((t, x) => t + num(x), 0));

/** Monthly amounts of the codes the form has no own line for ("in:CODE" income, "ex:CODE" expenses). */
const extras = (v: Values, kind: 'in' | 'ex') => sumValues(Object.fromEntries(Object.entries(v).filter(([k]) => k.startsWith(`${kind}:`))));

const GROSS: Record<Category, (v: Values, share: number) => number> = {
  agriculture: (v, share) => sumLines(CATEGORIES.agriculture.incomeLines.filter(l => !l.plain), v, share),
  manufacturing: (v, share) => Math.round(num(v.sales) * share),
  trading: (v, share) => Math.round((num(v.dailySales) * num(v.workingDays) * num(v.margin) * share) / 100),
  service: (v, share) => Math.round(num(v.dailyEarnings) * num(v.workingDays) * share),
  salary: v => Math.round(num(v.salary)),
};

export const activityTotals = (a: Activity) => {
  const share = activeMonths(a) / 12;
  const gross = GROSS[a.category](a.values, share) + Math.round(extras(a.values, 'in') * share);
  const expenses = sumLines(CATEGORIES[a.category].expenseLines, a.values, share) + Math.round(extras(a.values, 'ex') * share);
  return { gross, expenses, net: gross - expenses };
};

/** Only a husband or wife and unmarried children count for the loan; the rest is saved ("Recorded only"). */
export const earnerCounts = (e: Earner, relations: { code: string; counted?: boolean }[] = []) => {
  const known = relations.find(r => r.code === e.relation);
  const counted = known ? known.counted !== false : ['SPOUSE', ...CHILDREN].includes(e.relation);
  return counted && (!CHILDREN.includes(e.relation) || e.unmarried === 'yes');
};

/** Reducing-balance EMI, unrounded. */
const emiExact = (principal: number) => {
  const r = LOAN_ROI_PERCENT / 1200;
  return (principal * r) / (1 - Math.pow(1 + r, -LOAN_TENURE_MONTHS));
};
export const emiFor = (principal: number) => Math.round(emiExact(principal));

/** Largest loan, in ₹1,000 steps, whose EMI fits `maxEmi`. */
const loanForEmi = (maxEmi: number) => {
  let p = Math.floor(maxEmi / emiExact(1000)) * 1000;
  while (p > 0 && emiFor(p) > maxEmi) p -= 1000;
  return Math.max(0, p);
};

/** The running figures while the agent types (spec M16-M20); after a check the server's result replaces them. */
export const assess = (i: AssessmentInput): Assessment => {
  const netBusiness = i.activities.reduce((t, a) => t + activityTotals(a).net, 0);
  // Like the server's otherHouseholdIncome: with the earners that count.
  const counted = (e: Earner) => (earnerCounts(e, i.relations) ? num(e.monthlyIncome) : 0);
  const coApplicantIncome = counted(i.coApplicant);
  const otherIncome = sumValues(i.otherIncome) + i.members.reduce((t, m) => t + counted(m), 0);
  const householdIncome = netBusiness + coApplicantIncome + otherIncome;
  const householdExpenses = sumValues(i.household);
  const existingEmi = i.bureau.reduce((t, b) => t + b.emi, 0) + num(i.notInBureau);
  const surplus = householdIncome - householdExpenses - existingEmi;
  const annualIncome = householdIncome * 12;

  const pct = (emi: number) => (householdIncome > 0 ? ((existingEmi + emi) / householdIncome) * 100 : 100);
  const newEmi = emiFor(i.applied);
  const obligationPct = pct(newEmi);

  const headroom = (householdIncome * OBLIGATION_CAP) / 100 - existingEmi;
  const halfSurplus = surplus / 2;
  const maxEmi = Math.max(0, Math.floor(Math.min(headroom, halfSurplus)));
  const eligibleLoan = loanForEmi(maxEmi);
  const eligibleEmi = emiFor(eligibleLoan);

  const lenders = i.bureau.reduce((t, b) => t + b.lenders, 0) + 1; // + this loan
  const mfiDebt = i.bureau.reduce((t, b) => t + b.outstanding, 0) + i.applied;
  const maxDpd = Math.max(...i.bureau.map(b => b.dpd));

  return {
    netBusiness,
    coApplicantIncome,
    otherIncome,
    householdIncome,
    householdExpenses,
    existingEmi,
    surplus,
    annualIncome,
    incomeCap: INCOME_CAP,
    incomeOk: annualIncome <= INCOME_CAP,
    newEmi,
    obligationPct,
    obligationCap: OBLIGATION_CAP,
    obligationOk: obligationPct <= OBLIGATION_CAP,
    maxEmi,
    maxEmiBasis: halfSurplus <= headroom ? 'surplus' : 'cap',
    eligibleLoan,
    eligibleEmi,
    eligibleObligationPct: pct(eligibleEmi),
    withinEligible: i.applied <= eligibleLoan,
    lenders,
    mfiDebt,
    maxDpd,
    guardrailsOk: lenders <= MAX_LENDERS && mfiDebt <= MFI_DEBT_CAP && maxDpd <= MAX_DPD,
  };
};
