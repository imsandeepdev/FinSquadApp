import { BRANCH_MANAGER, CREDIT_MANAGER, OFFICER, PEOPLE } from '../../mock';
import { ChainNode } from './Chain';
import { FixItem } from './FixList';

export type StatusScenario = 'awaiting' | 'sentBack';

export const APPROVAL_TRAIL = [
  { title: `Field officer · ${OFFICER.name}`, subtitle: 'Submitted · KFS accepted · 03 Nov, 4:10 PM' },
  { title: `Branch Manager · ${BRANCH_MANAGER.name}`, subtitle: 'Group Recognition Test (GRT) passed, recommended · 03 Nov, 11:40 AM' },
];
export const CREDIT_STEP = { title: `Credit Manager · ${CREDIT_MANAGER.name}`, subtitle: 'Decision pending · bureau, policy, photos' };
export const PRE_DISBURSEMENT_STEP = { title: 'Pre-disbursement', subtitle: 'Bank, agreement, centre declaration' };

const KYC_OK = { icon: 'shieldCheck', tone: 'success' } as const;
const GRT_OK = { label: 'Group', id: 'JLG-2', status: 'Group test passed', ...KYC_OK };
const NO_LOAN = { label: 'Loan', id: 'Not yet', status: 'disbursal', todo: true };

export const CHAINS: Record<StatusScenario, ChainNode[]> = {
  awaiting: [
    { label: 'Customer', id: PEOPLE.sunita.id, status: 'KYC verified', ...KYC_OK },
    { label: 'Application', id: PEOPLE.sunita.appId!, status: 'Submitted', icon: 'send', tone: 'info', current: true },
    GRT_OK,
    NO_LOAN,
  ],
  sentBack: [
    { label: 'Customer', id: PEOPLE.kamla.id, status: 'KYC verified', ...KYC_OK },
    { label: 'Application', id: PEOPLE.kamla.appId!, status: 'Sent back', icon: 'clock', tone: 'warning', current: true },
    GRT_OK,
    NO_LOAN,
  ],
};

export const SENT_BACK = {
  title: 'Loan use is unclear',
  quote: '“Quotation is ₹38,000 for a sewing machine but the purpose says tailoring shop. Confirm the items and upload a fresh quotation. Business photo missing.”',
  by: `${CREDIT_MANAGER.name} · ${CREDIT_MANAGER.role} · 04 Nov, 3:20 PM`,
};

export const FIX_ITEMS: Omit<FixItem, 'done'>[] = [
  { key: 'quotation', title: 'Loan utilisation · quotation', subtitle: 'Stage 2 · items, amount, supplier' },
  { key: 'photo', title: 'Business photo', subtitle: 'Re-taken 05 Nov, 10:12 · ±7 m' },
];
