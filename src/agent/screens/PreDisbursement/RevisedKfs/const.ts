import { formatINR } from '../../../../common/utils/format';
import { PEOPLE } from '../../mock';

/** Credit sanctioned ₹20,000 on ₹25,000 applied (M10): KFS v2 replaces v1. */
export const BORROWER = PEOPLE.lalti;
export const OTP_SECONDS = 41;

interface Term {
  label: string;
  now: string;
  was: string;
}

export const CHANGED_TERMS: Term[] = [
  { label: 'Sanctioned amount', now: formatINR(20000), was: formatINR(25000) },
  { label: 'Installments', now: `${formatINR(1057)} × 23 + ${formatINR(1070)}`, was: formatINR(1322) },
  { label: 'Processing fee', now: formatINR(236), was: formatINR(295) },
  { label: 'Insurance premium', now: formatINR(300), was: formatINR(375) },
  { label: 'Net disbursal', now: formatINR(19464), was: formatINR(24330) },
  { label: 'Total repayable', now: formatINR(25381), was: formatINR(31724) },
];

export const SAME_TERMS = [
  { label: 'Interest · APR', value: '24.00% · 26.9%' },
  { label: 'Tenure', value: '24 months · Monthly' },
];
