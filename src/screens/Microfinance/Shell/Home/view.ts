import { IconName } from '../../../../components';
import { ToneName } from '../../../../res/colors/theme.types';
import { MFI_ROUTES } from '../../../../utils/const';
import { formatINR, formatMoney } from '../../../../utils/format';
import { HomeActivity, HomeCenter, HomeData } from '../../../../reduxSaga/TypeRequest/home/homeTypes';
import { TodayMeeting } from '../../../../reduxSaga/TypeRequest/collect';
import { AttentionItem, Target } from './const';
import { TABS } from '../../const';

/** Home's numbers and rows from API 74. Every count is the server's, so a tile and the list behind it agree; null data gives "–". */

const WEEK_DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const two = (n: number) => String(n).padStart(2, '0');

/** "Sun, 20 Dec 2026". */
export const longDate = (d: Date) => `${WEEK_DAYS[d.getDay()]}, ${two(d.getDate())} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;

/** "14:30" -> { time: "02:30", meridiem: "PM" }. */
export const clock = (hhmm: string) => {
  const [h, m] = hhmm.split(':').map(Number);
  return { time: `${two(h % 12 || 12)}:${two(m || 0)}`, meridiem: h < 12 ? 'AM' : 'PM' };
};
const clockText = (hhmm: string) => Object.values(clock(hhmm)).join(' ');

/** "Today · 10:00 AM" or "Wed, 23 Dec · 10:00 AM". */
export const meetingText = (c: Pick<HomeCenter, 'nextMeeting'>) => {
  const m = c.nextMeeting;
  if (!m) return 'No meeting planned';
  const d = new Date(`${m.date}T00:00:00`);
  return `${m.isToday ? 'Today' : `${WEEK_DAYS[d.getDay()]}, ${two(d.getDate())} ${MONTHS[d.getMonth()]}`} · ${clockText(m.time)}`;
};

const plural = (n: number, one: string) => `${n} ${one}${n === 1 ? '' : 's'}`;
export const groupsAndMembers = (c: Pick<HomeCenter, 'groups' | 'members'>) => `${plural(c.groups ?? 0, 'group')} · ${plural(c.members ?? 0, 'member')}`;

/** The meetings of today still to hold (not closed), by time. */
export const openMeetings = (d: HomeData | null): TodayMeeting[] =>
  [...(d?.meetings?.today ?? [])].filter(m => m.status !== 'CLOSED').sort((a, b) => a.time.localeCompare(b.time));

/** The center the officer goes to next when nothing meets today: the soonest later meeting (centers come soonest first). */
export const nextCenter = (d: HomeData | null): HomeCenter | undefined => d?.centers.find(c => c.nextMeeting && !c.nextMeeting.isToday);

const stage = (step: number): Target => ({ tab: TABS.CUSTOMERS, params: { stage: step } });
const APPLICATIONS = (status: string): Target => ({ tab: TABS.CUSTOMERS, params: { segment: 'applications', status } });
const OVERDUE: Target = { tab: TABS.COLLECT, params: { view: 'overdue' } };
const STAGE_GROUP = 5;
const STAGE_KYC = 1;
const STAGE_CREDIT = 7;

/** The GRTs of today: one opens its group, more open the group stage. */
const grtTarget = (d: HomeData): Target => (d.grtToday.length === 1 ? { route: MFI_ROUTES.GROUP, params: { groupId: d.grtToday[0].groupId } } : stage(STAGE_GROUP));

export interface HeroStat {
  /** Under the icon, two short lines: "KYC pending". */
  label: string;
  /** The whole name, read out by screen readers. */
  name: string;
  /** The small chip in the collapsed header: "3 KYC". */
  chip: (n: number | string) => string;
  /** Null: not known. */
  value: number | null;
  more?: boolean;
  icon: IconName;
  tone: ToneName;
  to: Target;
}

export const heroStats = (d: HomeData | null): HeroStat[] => [
  { label: 'KYC pending', name: 'KYC pending', chip: n => `${n} KYC`, value: d ? d.counts.kycPending : null, icon: 'idcard', tone: 'info', to: stage(STAGE_KYC) },
  { label: 'GRT today', name: 'Group recognition tests today', chip: n => `${n} GRT`, value: d ? d.counts.grtToday : null, icon: 'users', tone: 'success', to: d ? grtTarget(d) : stage(STAGE_GROUP) },
  { label: 'With credit', name: 'Waiting for the credit team', chip: n => `${n} credit`, value: d ? d.counts.withCredit : null, icon: 'hourglass', tone: 'review', to: stage(STAGE_CREDIT) },
  { label: 'Payouts pending', name: 'Payouts pending', chip: n => `${n} payouts`, value: d ? d.counts.payoutsPending : null, icon: 'banknote', tone: 'warning', to: { route: MFI_ROUTES.PAYOUTS } },
];

/** Most urgent first; rows with nothing to do are left out by the card. */
export const attentionItems = (d: HomeData | null): AttentionItem[] => {
  if (!d) return [];
  const sentBackSub = d.sentBackName ? (d.counts.sentBack > 1 ? `${d.sentBackName} and ${d.counts.sentBack - 1} more` : d.sentBackName) : 'Fix and send again';
  const meetings = openMeetings(d);
  return [
    { icon: 'refresh', tone: 'warning', title: 'Sent back by credit', sub: sentBackSub, count: d.counts.sentBack, to: APPLICATIONS('sentBack') },
    { icon: 'users', tone: 'info', title: 'GRT today', sub: d.grtToday.map(g => `${g.name} · ${g.center.name}`).slice(0, 2).join(' · '), count: d.grtToday.length, to: grtTarget(d) },
    { icon: 'alert', tone: 'danger', title: 'Overdue', sub: d.overdue ? `${plural(d.overdue.customers, 'customer')} · ${formatMoney(d.overdue.amount)}` : '', count: d.overdue?.customers ?? 0, to: OVERDUE },
    { icon: 'xCircle', tone: 'danger', title: 'Broken promises', sub: 'The day passed without the money', count: d.promises?.broken ?? 0, to: OVERDUE },
    { icon: 'calendar', tone: 'warning', title: 'Promised for today', sub: 'Customers who said they pay today', count: d.promises?.today ?? 0, to: OVERDUE },
    { icon: 'clipboard', tone: 'warning', title: 'Payouts pending', sub: 'Papers to finish, or waiting for the payout', count: d.counts.payoutsPending, to: { route: MFI_ROUTES.PAYOUTS } },
    { icon: 'calendar', tone: 'info', title: 'Center meetings today', sub: meetings.map(m => `${m.name} ${m.time}`).slice(0, 2).join(' · '), count: meetings.length, to: { tab: TABS.COLLECT } },
    { icon: 'idcard', tone: 'warning', title: 'KYC pending', sub: 'Onboarding not finished', count: d.counts.kycPending, to: stage(STAGE_KYC) },
  ];
};

/** Customers waiting per stage (1 to 10), the server's counts. */
export const stageCounts = (d: HomeData | null): Record<number, number> => Object.fromEntries((d?.stages ?? []).map(s => [s.step, s.count]));

/** Each stage tile opens the customers waiting in it (GET /mobile/customers?stage=). */
export const STAGE_TARGETS: Target[] = Array.from({ length: 10 }, (_, i) => stage(i + 1));

/** Where an activity row goes: the group, else the loan, else the customer. */
export const activityTarget = (a: HomeActivity): Target | { customerId: number } | null =>
  a.groupId ? { route: MFI_ROUTES.GROUP, params: { groupId: a.groupId } }
    : a.loanId ? { route: MFI_ROUTES.LOAN_ACCOUNT, params: { loanId: a.loanId } }
      : a.customerId ? { customerId: a.customerId }
        : null;

/** "10:48" today, else "22 Dec". */
export const whenText = (iso: string, now = new Date()) => {
  const d = new Date(iso);
  return d.toDateString() === now.toDateString() ? `${two(d.getHours())}:${two(d.getMinutes())}` : `${two(d.getDate())} ${MONTHS[d.getMonth()]}`;
};

/** "Mon" of a YYYY-MM-DD. */
export const dayName = (date: string) => WEEK_DAYS[new Date(`${date}T00:00:00`).getDay()];

/** "₹38.2 L" from one lakh on, the exact amount below. */
export const shortMoney = (n: number) => (n >= 100000 ? `₹${(n / 100000).toFixed(1)} L` : formatINR(n));
