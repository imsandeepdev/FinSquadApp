import { IconName } from '../../../../common/components';
import { MFI_ROUTES } from '../../../../common/utils/const';
import { formatINR, formatNumber } from '../../../../common/utils/format';
import { DEMO_LOAN, OPERATIONS_USER, PEOPLE } from '../../mock';

export type RepaymentMode = 'cash' | 'upi' | 'autopay';
export type ItemStatus = 'done' | 'current' | 'pending' | 'skip' | 'failed';
/** Who does the item: 'you' = the field officer reading this screen. */
export type Owner = 'you' | 'customer' | 'operations' | 'credit' | 'system';

export const OWNER_LABEL: Record<Owner, string> = { you: 'You', customer: 'Customer', operations: 'Operations', credit: 'Credit team', system: 'System' };

export interface ChecklistItem {
  key: string;
  title: string;
  owner: Owner;
  /** Detail line under the title. */
  meta: string;
  status: ItemStatus;
  /** Glyph shown until the item is done. */
  icon?: IconName;
  /** Checks this row stands for in the "n of 7" count (default 1). */
  count?: number;
  action?: { label: string; route: string; toast?: string };
}

/** The NextStepCard shown while this row leads: your own task (now) or someone else's (waiting). */
export interface StepCopy {
  title: string;
  description: string;
}

export interface Cta {
  label: string;
  /** What the card above the checklist says while this button leads. */
  card: StepCopy;
  icon?: IconName;
  route: string;
  /** What the tap leads to, shown as the NEXT strip above the button. */
  next: string;
  /** Feedback shown as the button opens its screen ("Link resent by SMS"). */
  toast?: string;
  /** "Then operations marks it ready to disburse" above the button. */
  hint?: boolean;
}

export interface BankInfo {
  tile: string;
  name: string;
  detail: string;
  holder: string;
}

export interface PreDisbCase {
  subtitle: string;
  items: ChecklistItem[];
  /** The primary button for the first open checklist row (by row key). */
  ctas: Record<string, Cta>;
  bank: BankInfo;
}

export const MODE_OPTIONS = [
  { label: 'Cash at center', value: 'cash' },
  { label: 'UPI', value: 'upi' },
  { label: 'Autopay', value: 'autopay' },
];

/** Mockups 175 / 176: Sunita Devi, repaying in cash, only the centre declaration is left. */
export const CASH_CASE: PreDisbCase = {
  subtitle: `Sanctioned ${formatINR(DEMO_LOAN.amount)}`,
  items: [
    { key: 'sanction', title: 'Sanction letter generated', owner: 'system', meta: 'SAN-2311 · 04 Nov', status: 'done' },
    { key: 'kfs', title: 'Key Fact Statement (KFS) matches sanctioned terms', owner: 'customer', meta: 'KFS v1 accepted', status: 'done' },
    { key: 'agreement', title: 'Loan agreement e-signed', owner: 'customer', meta: 'Aadhaar eSign 05 Nov', status: 'done' },
    { key: 'insurance', title: 'Insurance policy issued', owner: 'operations', meta: 'credit-life', status: 'done' },
    { key: 'bank', title: 'Bank account verified', owner: 'you', meta: 'penny drop ✓', status: 'done' },
    { key: 'photo', title: 'House photo re-taken', owner: 'you', meta: 'Credit condition · 05 Nov, 10:20', status: 'done' },
    {
      key: 'declaration',
      title: 'Centre declaration signed',
      owner: 'you',
      meta: 'Rampur Center 04',
      status: 'current',
      icon: 'pen',
      action: { label: 'Sign', route: MFI_ROUTES.CENTRE_DECLARATION },
    },
    { key: 'mandate', title: 'Autopay mandate', owner: 'customer', meta: 'Only when repayment is Autopay', status: 'skip', icon: 'minus' },
  ],
  ctas: {
    declaration: {
      card: {
        title: 'Sign the centre declaration',
        description: 'The first member present signs once for the whole batch, and the members present hear it read out.',
      },
      label: 'Sign centre declaration',
      icon: 'pen',
      route: MFI_ROUTES.CENTRE_DECLARATION,
      next: 'Centre declaration · a member signs',
      hint: true,
    },
  },
  bank: {
    tile: 'BOB',
    name: 'Bank of Baroda',
    detail: 'XXXXXX5521 · Savings · BARB0MOHANL',
    holder: PEOPLE.sunita.name,
  },
};

/** Mockup 178: Rekha Bind on Autopay, eSign link and mandate approval are with the customer. */
export const AUTOPAY_CASE: PreDisbCase = {
  subtitle: `${PEOPLE.rekha.name} · ${PEOPLE.rekha.appId}`,
  items: [
    { key: 'sanction', title: 'Sanction letter · Key Fact Statement (KFS) · insurance', owner: 'system', meta: 'System, customer, operations', status: 'done', count: 3 },
    { key: 'bank', title: 'Bank account verified', owner: 'you', meta: 'SBI · XXXXXX3307 · 100% match', status: 'done' },
    { key: 'declaration', title: 'Centre declaration signed', owner: 'you', meta: 'Rampur Center 04 · 06 Nov', status: 'done' },
    {
      key: 'agreement',
      title: 'Loan agreement e-signed',
      owner: 'you',
      meta: 'You send the link, she signs · sent 10:20',
      status: 'current',
      icon: 'pen',
      action: { label: 'eSign link', route: MFI_ROUTES.ESIGN, toast: `eSign link sent to ${PEOPLE.rekha.name} by SMS` },
    },
    {
      key: 'mandate',
      title: 'Autopay mandate',
      owner: 'customer',
      meta: 'She approves the link · awaiting approval',
      status: 'pending',
      icon: 'repeat',
      action: { label: 'Resend', route: MFI_ROUTES.MANDATE, toast: 'Mandate link resent by SMS' },
    },
  ],
  // The agreement comes first, then the mandate: the button always follows the first open row.
  ctas: {
    agreement: {
      card: {
        title: `Send the eSign link to ${PEOPLE.rekha.name.split(' ')[0]}`,
        description: 'She signs the loan agreement with Aadhaar eSign (an online signature), then the co-applicant signs.',
      },
      label: 'Send eSign link by SMS',
      icon: 'send',
      route: MFI_ROUTES.ESIGN,
      toast: `eSign link sent to ${PEOPLE.rekha.name} by SMS`,
      next: 'Loan agreement · both signers',
      hint: true,
    },
    mandate: {
      card: {
        title: `${PEOPLE.rekha.name.split(' ')[0]} approves the autopay mandate`,
        description: 'She approves the auto-debit from the SMS link. Resend it if she has not got it.',
      },
      label: 'Resend mandate link by SMS',
      icon: 'send',
      route: MFI_ROUTES.MANDATE,
      toast: 'Mandate link resent by SMS',
      next: 'Repayment mandate · UPI or e-NACH',
      hint: true,
    },
  },
  bank: {
    tile: 'SBI',
    name: 'State Bank of India',
    detail: 'XXXXXX3307 · Savings · SBIN0003361',
    holder: PEOPLE.rekha.name,
  },
};

/** Everything is done: the next step is to watch the payout. */
export const READY_CTA: Cta = {
  card: {
    title: 'All yours is done · waiting for Operations to mark ready',
    description: 'Operations checks the file and marks it ready to disburse. Then finance sends the money.',
  },
  label: 'Track disbursement', route: MFI_ROUTES.DISBURSEMENT,
  next: 'Disbursement status · payout by operations',
};

/** Rows the officer finished on their screens (centre declaration, eSign) tick off; the first open row becomes the current one. */
export const withProgress = (items: ChecklistItem[], doneKeys: string[]): ChecklistItem[] => {
  const marked = items.map(it => (doneKeys.includes(it.key) ? { ...it, status: 'done' as const, action: undefined } : it));
  const open = (it: ChecklistItem) => it.status === 'current' || it.status === 'pending';
  const first = marked.findIndex(open);
  return marked.map((it, i) => (open(it) ? { ...it, status: i === first ? ('current' as const) : ('pending' as const) } : it));
};

const SCHEDULE_ROWS = [
  { n: 1, due: '08 Dec 26', principal: 986, interest: 600, balance: 29014 },
  { n: 2, due: '12 Jan 27', principal: 1006, interest: 580, balance: 28008 },
  { n: 3, due: '09 Feb 27', principal: 1026, interest: 560, balance: 26982 },
  { n: 4, due: '09 Mar 27', principal: 1046, interest: 540, balance: 25936 },
];

export const SCHEDULE_PREVIEW = SCHEDULE_ROWS.map(r => ({
  n: String(r.n),
  due: r.due,
  emi: formatNumber(DEMO_LOAN.emi),
  principal: formatNumber(r.principal),
  interest: formatNumber(r.interest),
  balance: formatNumber(r.balance),
}));

export const PAYOUT = {
  mode: 'IMPS',
  plannedDate: 'Fri 06 Nov 2026',
  net: DEMO_LOAN.netDisbursal,
};

/** Operations view (mockup 181). */
export const OPS_VIEW = {
  applicant: PEOPLE.sunita,
  grade: 'A2 — Low',
  appId: PEOPLE.sunita.appId,
  officer: OPERATIONS_USER.name,
  account: 'BOB XXXXXX5521',
  checks: [
    'Sanction letter generated',
    'Key Fact Statement (KFS) matches sanctioned terms',
    'Loan agreement e-signed',
    'Insurance policy issued',
    'Bank account verified · 100%',
    'House photo re-taken',
    'Centre declaration signed',
  ],
};
