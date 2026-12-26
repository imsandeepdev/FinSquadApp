import { CENTERS, OFFICER, PEOPLE, Person } from '../../mock';

export type Role = 'agent' | 'finance';
/** Who can clear the blocker. */
export type Owner = 'officer' | 'customer' | 'ops';

export interface PendingRow {
  id: string;
  name: string;
  appId: string;
  group: string;
  center: string;
  amount: number;
  owner: Owner;
  tone: 'danger' | 'warning';
  /** Reason as the field officer reads it / as finance reads it. */
  agentReason: string;
  financeReason: string;
}

const row = (p: Person, amount: number, rest: Pick<PendingRow, 'owner' | 'tone' | 'agentReason' | 'financeReason'>): PendingRow => ({
  id: p.appId!,
  name: p.name,
  appId: p.appId!,
  group: p.group!,
  center: p.center!,
  amount,
  ...rest,
});

/** Mockups 183 / 186. Raw reason codes (NAME_MISMATCH, MANDATE_PENDING, TIMEOUT) are shown as plain sentences. */
export const PENDING: PendingRow[] = [
  row(PEOPLE.geeta, 29196, {
    owner: 'officer',
    tone: 'danger',
    agentReason: 'Bank account name mismatch (penny-drop 62%)',
    financeReason: 'Name mismatch (penny-drop 62%)',
  }),
  row(PEOPLE.kamla, 24330, {
    owner: 'customer',
    tone: 'warning',
    agentReason: 'Autopay mandate not yet approved by customer',
    financeReason: 'Autopay mandate not approved',
  }),
  row(PEOPLE.meena, 31142, {
    owner: 'ops',
    tone: 'danger',
    agentReason: 'IMPS failed — beneficiary bank timeout',
    financeReason: 'IMPS failed — beneficiary bank timeout · 2 tries',
  }),
];

export interface CompletedRow {
  appId: string;
  name: string;
  group: string;
  center: string;
  amount: number;
  /** UTR is shown by its last 4 digits only. */
  utrLast4: string;
  time: string;
}

const done = (p: Person, amount: number, utrLast4: string, time: string): CompletedRow => ({
  appId: p.appId!,
  name: p.name,
  group: p.group!,
  center: p.center!,
  amount,
  utrLast4,
  time,
});

/** First 5 of the 12 credited today (mockup 185). */
export const COMPLETED: CompletedRow[] = [
  done(PEOPLE.sunita, 29196, '8124', '10:42'),
  done(PEOPLE.rekha, 29196, '8127', '10:43'),
  done(PEOPLE.pushpa, 19464, '8131', '10:43'),
  done(PEOPLE.lalti, 19464, '8166', '11:05'),
  done(PEOPLE.anita, 17518, '8170', '11:06'),
];

export const COMPLETED_TODAY = { count: 12, amount: 348000 };

export const BRANCH = OFFICER.branch;
export const TODAY_DATE = '06 Nov 2026';
export const DATE_OPTIONS = [TODAY_DATE, '05 Nov 2026', '04 Nov 2026'].map(d => ({ label: d, value: d }));
export const CENTER_OPTIONS = [
  { label: 'All centers', value: 'all' },
  ...CENTERS.filter(c => c.status === 'Active').map(c => ({ label: c.name, value: c.code })),
];
