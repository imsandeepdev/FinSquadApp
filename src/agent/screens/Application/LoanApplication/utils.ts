import { parseDate } from '../../../../common/components/AppDatePicker';
import { formatINR } from '../../../../common/utils/format';

export type Frequency = 'weekly' | 'fortnightly' | 'monthly';

/** Rate of the demo loans; a live scheme brings its own interestRate. */
export const ROI_PERCENT = 24;
const PERIODS_PER_YEAR: Record<Frequency, number> = { weekly: 52, fortnightly: 26, monthly: 12 };

export interface Instalment {
  n: number;
  amount: number;
  principal: number;
  interest: number;
  balance: number;
}

export interface Quote {
  /** Number of instalments. */
  count: number;
  emi: number;
  /** The last instalment absorbs the rounding. */
  last: number;
  interest: number;
  total: number;
  rows: Instalment[];
}

/** Reducing-balance quote (spec 7.4 / M24): months x periods-a-year / 12 instalments at ROI / periods-a-year. */
export const buildQuote = (principal: number, months: number, frequency: Frequency, ratePercent = ROI_PERCENT): Quote => {
  const perYear = PERIODS_PER_YEAR[frequency];
  const count = Math.round((months * perYear) / 12);
  const rate = ratePercent / 100 / perYear;
  const emi = Math.round(rate ? (principal * rate) / (1 - Math.pow(1 + rate, -count)) : principal / count);
  const rows: Instalment[] = [];
  // Balance and interest stay unrounded; only the displayed figures are rounded (the last instalment absorbs the difference).
  let balance = principal;
  for (let n = 1; n <= count; n++) {
    const interest = balance * rate;
    const amount = n === count ? Math.round(balance + interest) : emi;
    balance -= amount - interest;
    rows.push({ n, amount, principal: Math.round(amount - interest), interest: Math.round(interest), balance: Math.max(0, Math.round(balance)) });
  }
  const last = rows[count - 1].amount;
  const total = emi * (count - 1) + last;
  return { count, emi, last, interest: total - principal, total, rows };
};

/** One instalment as a monthly figure, to compare with what the household can pay. */
export const monthlyOf = (instalment: number, frequency: Frequency) => Math.round((instalment * PERIODS_PER_YEAR[frequency]) / 12);

/** Dropdown options for the loan amount: every `step` from min to max; those above the eligible limit say so. */
export const amountOptions = (min: number, max: number, step: number, limit: number) =>
  Array.from({ length: Math.floor((max - min) / step) + 1 }, (_, i) => {
    const value = min + i * step;
    return { value: String(value), label: `${formatINR(value)}${value > limit ? ' · above limit' : ''}` };
  });

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const pad = (n: number) => String(n).padStart(2, '0');

/** "08 Dec 26" (schedule) or "08 Dec 2026" (long). */
export const formatDay = (d: Date, long = false) =>
  `${pad(d.getDate())} ${MONTHS[d.getMonth()]} ${long ? d.getFullYear() : pad(d.getFullYear() % 100)}`;

/** "05/01/1984" -> "05 Jan 1984". */
export const longDate = (ddmmyyyy: string) => {
  const d = parseDate(ddmmyyyy);
  return d ? formatDay(d, true) : '';
};

/** Whole years between a "DD/MM/YYYY" birth date and `asOf`; null when the date is incomplete. */
export const ageOn = (ddmmyyyy: string, asOf: Date): number | null => {
  const dob = parseDate(ddmmyyyy);
  if (!dob) return null;
  const birthdayPassed = asOf.getMonth() > dob.getMonth() || (asOf.getMonth() === dob.getMonth() && asOf.getDate() >= dob.getDate());
  return asOf.getFullYear() - dob.getFullYear() - (birthdayPassed ? 0 : 1);
};

/** Instalment due dates: monthly keeps the first date's weekday-of-month (2nd Tuesday), others step 7 / 14 days. */
export const dueDates = (first: Date, frequency: Frequency, count: number): Date[] =>
  Array.from({ length: count }, (_, i) => {
    if (frequency !== 'monthly') {
      return new Date(first.getFullYear(), first.getMonth(), first.getDate() + i * (frequency === 'weekly' ? 7 : 14));
    }
    const nth = Math.ceil(first.getDate() / 7);
    const firstOfMonth = new Date(first.getFullYear(), first.getMonth() + i, 1);
    const offset = (first.getDay() - firstOfMonth.getDay() + 7) % 7;
    return new Date(firstOfMonth.getFullYear(), firstOfMonth.getMonth(), 1 + offset + (nth - 1) * 7);
  });
