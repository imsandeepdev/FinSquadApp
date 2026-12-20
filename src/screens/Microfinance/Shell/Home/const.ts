import { IconName } from '../../../../components';
import { ToneName } from '../../../../res/colors/theme.types';
import { MFI_ROUTES } from '../../../../utils/const';
import { TABS, STEP } from '../../const';
import { CENTERS, CenterInfo, OFFICER, PEOPLE, TODAY } from '../../mock';
import { EXTRA_PEOPLE } from '../extraPeople';

/** Demo member names per center for the Home rail's avatar stacks (Home is still demo data). */
const NAMES: Record<string, string[]> = {
  'RMP-C04': [PEOPLE.sunita, PEOPLE.kamla, PEOPLE.rekha, PEOPLE.pushpa, PEOPLE.geeta].map(p => p.name),
  'BTP-C01': ['Rani Devi', 'Parvati Singh', 'Shanti Devi', 'Lakshmi Verma'],
  'KTH-C02': ['Chandni Gupta', 'Babita Rani', 'Poonam Yadav', 'Seema Kumari'],
  'SRI-C03': [PEOPLE.usha, EXTRA_PEOPLE.radha, EXTRA_PEOPLE.munni, EXTRA_PEOPLE.phool].map(p => p.name),
};

/** One entry per member so the AvatarStack's "+N" is right; only the first few have real names. */
const memberNames = (c: CenterInfo): string[] => Array.from({ length: c.members }, (_, i) => NAMES[c.code]?.[i] ?? `Member ${i + 1}`);

export type Target = { route: string; params?: object } | { tab: (typeof TABS)[keyof typeof TABS] };

/** Open work behind the header tiles and the lifecycle badges (same numbers in both places). */
export const PENDING = { kyc: 5, grt: 2, credit: 7, disburse: 3 };

export const HERO_STATS: { label: string; value: number; icon: IconName; tone: ToneName; to: Target }[] = [
  { label: 'KYC pending', value: PENDING.kyc, icon: 'idcard', tone: 'info', to: { route: MFI_ROUTES.WORKLIST, params: { stage: 'kyc_pending' } } },
  { label: 'GRT scheduled today', value: PENDING.grt, icon: 'calendar', tone: 'success', to: { route: MFI_ROUTES.WORKLIST, params: { stage: 'grt_today' } } },
  { label: 'Awaiting credit approval', value: PENDING.credit, icon: 'hourglass', tone: 'review', to: { route: MFI_ROUTES.WORKLIST, params: { stage: 'awaiting_credit' } } },
  { label: 'Disbursements pending', value: PENDING.disburse, icon: 'banknote', tone: 'warning', to: { route: MFI_ROUTES.DISBURSEMENT } },
];

export const DATE_LINE = `${TODAY.date} · ${OFFICER.branch} · ${OFFICER.branchCode}`;
export const UNREAD_NOTIFICATIONS = 3;

/** Today's collection by payment mode: 21,480 + 7,320 + 7,650 = 36,450 (same total as the Collect tab). */
export const COLLECTION = {
  centers: 3,
  collected: 36450,
  due: 48600,
  modes: [
    { key: 'cash', label: 'Cash', amount: 21480 },
    { key: 'upi', label: 'UPI', amount: 7320 },
    { key: 'autopay', label: 'Autopay', amount: 7650 },
  ],
} as const;

export const NEXT_MEETING = {
  time: '10:00',
  meridiem: 'AM',
  center: CENTERS[0].name,
  groups: 4,
  members: CENTERS[0].members,
  due: 18240,
};

/** Where each lifecycle icon (stage 1..10) goes. Centers / Collect are bottom tabs. */
export const STAGE_TARGETS: Target[] = [
  { route: MFI_ROUTES.NEW_CUSTOMER },
  { route: MFI_ROUTES.INCOME_ASSESSMENT },
  { route: MFI_ROUTES.LOAN_APPLICATION },
  { tab: TABS.CENTERS },
  { route: MFI_ROUTES.GROUP },
  { route: MFI_ROUTES.KFS },
  { route: MFI_ROUTES.WORKLIST, params: { stage: 'awaiting_credit' } },
  { route: MFI_ROUTES.PRE_DISBURSEMENT },
  { route: MFI_ROUTES.DISBURSEMENT },
  { tab: TABS.COLLECT },
];

/** Badge on the lifecycle icon, by stage number. */
export const STAGE_COUNTS: Record<number, number> = {
  [STEP.onboard]: PENDING.kyc,
  [STEP.group]: PENDING.grt,
  [STEP.approval]: PENDING.credit,
  [STEP.disburse]: PENDING.disburse,
};

export const FOLLOW_UPS = { today: 3, overdue: 1, next: '17:00' };

/** Offline Home: the sync queue grouped by kind (the same 14 records as the Sync queue screen). */
export const WAITING_TO_SYNC: { icon: IconName; title: string; subtitle: string; count: number }[] = [
  { icon: 'wallet', title: 'Collections · Bhatpur Center 01', subtitle: '10 receipts · OFF-7F2A-0031 to 0040', count: 10 },
  { icon: 'userPlus', title: 'Customer onboarding', subtitle: 'Savitri Verma · Anita Kushwaha', count: 2 },
  { icon: 'trending', title: 'Income assessment', subtitle: 'Kamla Yadav · APP-1067', count: 1 },
  { icon: 'users', title: 'CGT session', subtitle: 'Durga JLG-3 · CGT 2', count: 1 },
];

export const WAITING_TOTAL = WAITING_TO_SYNC.reduce((n, r) => n + r.count, 0);

export interface AttentionItem {
  icon: IconName;
  tone: ToneName;
  title: string;
  sub: string;
  count: number;
  to: Target;
}

/** Most urgent first. The "records to sync" row is added by Home only while offline. */
export const ATTENTION: AttentionItem[] = [
  {
    icon: 'refresh',
    tone: 'warning',
    title: 'Sent back by credit',
    sub: 'Kamla Yadav · fix and resubmit',
    count: 1,
    to: { route: MFI_ROUTES.APPLICATION_STATUS, params: { scenario: 'sentBack' } },
  },
  {
    icon: 'calendar',
    tone: 'info',
    title: 'GRT today',
    sub: 'Laxmi JLG-2 10:30 · Durga JLG-3 14:00',
    count: PENDING.grt,
    to: { route: MFI_ROUTES.WORKLIST, params: { stage: 'grt_today' } },
  },
  { icon: 'alert', tone: 'danger', title: 'Overdue', sub: '4 members · ₹4,445', count: 4, to: { route: MFI_ROUTES.OVERDUE } },
  {
    icon: 'idcard',
    tone: 'warning',
    title: 'KYC pending',
    sub: 'Aadhaar or photo still to finish',
    count: PENDING.kyc,
    to: { route: MFI_ROUTES.WORKLIST, params: { stage: 'kyc_pending' } },
  },
];

/** This week in rupees. Mon and Tue are collected; the rest are the planned dues. */
export const WEEK = {
  days: [
    { day: 'Mon', amount: 28600 },
    { day: 'Tue', amount: 36450, today: true },
    { day: 'Wed', amount: 31200, planned: true },
    { day: 'Thu', amount: 24800, planned: true },
    { day: 'Fri', amount: 19400, planned: true },
    { day: 'Sat', amount: 12900, planned: true },
    { day: 'Sun', amount: 0, planned: true },
  ],
  /** Same days last week; 65,050 is +4%. */
  lastWeek: 62550,
};

export const PORTFOLIO = { active: 142, outstandingLakh: 38.2, efficiency: 96, par30: 2.8, disbursedLakh: 12.4, disbursedLoans: 41 };

/** Next meeting and amount due per center (the Collect tab has the same Rampur / Sarai / Bhatpur numbers). */
const CENTER_EXTRA: Record<string, { next: string; due: number }> = {
  'RMP-C04': { next: 'Today · 10:00 AM', due: 18240 },
  'BTP-C01': { next: 'Tue 12 Jan · 08:30 AM', due: 15180 },
  'KTH-C02': { next: 'Wed 09 Dec · 11:00 AM', due: 14730 },
  'SRI-C03': { next: 'Tue 15 Dec · 07:30 AM', due: 15180 },
  Pending: { next: 'Not scheduled yet', due: 0 },
};

export const CENTER_CARDS = CENTERS.map(c => ({
  code: c.code,
  name: c.name,
  members: c.members,
  names: memberNames(c),
  pending: c.status === 'Pending sync',
  ...CENTER_EXTRA[c.code],
}));

export interface Activity {
  icon: IconName;
  tone: ToneName;
  title: string;
  sub: string;
  time: string;
  /** Not on the server yet: shown as "Not synced" while offline. */
  unsynced?: boolean;
  /** No target = a toast. */
  to?: Target;
}

export const ACTIVITY: Activity[] = [
  { icon: 'receipt', tone: 'success', title: 'Receipt saved', sub: '₹1,586 · OFF-7F2A-0040', time: '08:42', unsynced: true, to: { route: MFI_ROUTES.RECEIPT } },
  { icon: 'users', tone: 'info', title: 'GRT passed', sub: 'Sita JLG-1 · 5 members', time: '08:15' },
  { icon: 'pen', tone: 'success', title: 'KFS accepted', sub: 'Sunita Devi · APP-1066', time: 'Yesterday', to: { route: MFI_ROUTES.APPLICATION_STATUS, params: { scenario: 'awaiting' } } },
  { icon: 'shieldCheck', tone: 'success', title: 'Account verified', sub: 'Chandni Gupta · penny drop ₹1', time: 'Yesterday' },
  {
    icon: 'userPlus',
    tone: 'neutral',
    title: 'Customer onboarded',
    sub: 'Savitri Verma · KYC pending',
    time: 'Yesterday',
    unsynced: true,
    to: { route: MFI_ROUTES.WORKLIST, params: { stage: 'kyc_pending' } },
  },
  { icon: 'users', tone: 'neutral', title: 'Group created', sub: 'Durga JLG-3 · 5 members', time: 'Mon', to: { route: MFI_ROUTES.GROUP, params: { group: 'durga' } } },
];
