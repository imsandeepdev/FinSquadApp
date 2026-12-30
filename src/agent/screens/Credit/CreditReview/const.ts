import { IconName } from '../../../../common/components';
import { formatINR } from '../../../../common/utils/format';
import { DEMO_LOAN, PEOPLE } from '../../mock';
import { INCOME_CAP, MAX_DPD, MAX_LENDERS, MFI_DEBT_CAP, OBLIGATION_CAP, SCENARIOS } from '../../Income/IncomeAssessment/const';
import { assess } from '../../Income/IncomeAssessment/utils';

const sunita = PEOPLE.sunita;
// Same assessment the field officer saved in the income assessment (step 2), so the numbers cannot drift apart.
const r = assess({ ...SCENARIOS.eligible, applied: DEMO_LOAN.amount });

export const SUMMARY = {
  name: sunita.name,
  meta: `${sunita.group} · ${sunita.center}`,
  amount: formatINR(DEMO_LOAN.amount),
  terms: `${DEMO_LOAN.tenureMonths} mo · ${DEMO_LOAN.frequency.toLowerCase()}`,
};

export const BUREAU_TILES = [
  { label: 'Score', value: sunita.score ?? 0, money: false },
  { label: 'Lenders', value: r.lenders - 1, money: false },
  { label: 'Overdue', value: 0, money: true },
  { label: 'Enq. 90 d', value: 2, money: false },
];

export interface Rule {
  text: string;
  tone: 'success' | 'warning' | 'danger';
  icon: IconName;
}

const passed = (ok: boolean, text: string): Rule => (ok ? { text, tone: 'success', icon: 'check' } : { text, tone: 'danger', icon: 'xCircle' });

export const RULES: Rule[] = [
  passed(r.incomeOk, `Household income ${formatINR(r.annualIncome)} ≤ ${formatINR(INCOME_CAP)} / yr`),
  passed(r.obligationOk, `Obligation ${r.obligationPct.toFixed(1)}% (cap ${OBLIGATION_CAP}%)`),
  passed(true, 'Age 38 · within 18–60'),
  passed(r.lenders <= MAX_LENDERS && r.mfiDebt <= MFI_DEBT_CAP, `Lenders ${r.lenders} of ${MAX_LENDERS} · Microfinance debt ${formatINR(r.mfiDebt)} of ${formatINR(MFI_DEBT_CAP)}`),
  passed(r.maxDpd <= MAX_DPD, `No write-off or days past due (DPD) > ${MAX_DPD} in 24 months`),
  passed(true, 'Group Recognition Test (GRT) passed · loan terms (KFS) accepted'),
  { text: 'House photo slightly blurred — re-check', tone: 'warning', icon: 'alert' },
];

export const EVIDENCE = [
  { label: 'Customer' },
  { label: 'Business' },
  { label: 'House · blurred', flagged: true },
];
export const EVIDENCE_NOTE = 'Geo-tags within 420 m of the center · visited 29 Oct, 11:40 AM';
