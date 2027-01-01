import { IconName } from '../../../../common/components';
import { ToneName } from '../../../../common/res/colors/theme.types';
import { MFI_ROUTES } from '../../../../common/utils/const';
import { formatMoney } from '../../../../common/utils/format';
import { HomeCenter, HomeData } from '../../../../reduxSaga/TypeRequest/home/homeTypes';
import { ReceiptsWaiting, TodayMeeting } from '../../../../reduxSaga/TypeRequest/collect';
import { AttentionItem, Target } from './const';
import { STEP, TABS } from '../../const';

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

/** The GRTs of today: one opens its group, more open the group stage. */
const grtTarget = (d: HomeData): Target => (d.grtToday.length === 1 ? { route: MFI_ROUTES.GROUP, params: { groupId: d.grtToday[0].groupId } } : stage(STEP.group));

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
  { label: 'KYC pending', name: 'KYC pending', chip: n => `${n} KYC`, value: d ? d.counts.kycPending : null, icon: 'idcard', tone: 'info', to: stage(STEP.onboard) },
  { label: 'GRT today', name: 'Group recognition tests today', chip: n => `${n} GRT`, value: d ? d.counts.grtToday : null, icon: 'users', tone: 'success', to: d ? grtTarget(d) : stage(STEP.group) },
  { label: 'With credit', name: 'Waiting for the credit team', chip: n => `${n} credit`, value: d ? d.counts.withCredit : null, icon: 'hourglass', tone: 'review', to: stage(STEP.approval) },
  { label: 'Disburse pending', name: 'Disburse pending', chip: n => `${n} disburse`, value: d ? d.counts.payoutsPending : null, icon: 'banknote', tone: 'warning', to: { route: MFI_ROUTES.PAYOUTS } },
];

/** Why someone is on "To call or visit today" (74 `follow.items[].why`). */
export const FOLLOW_WHY: Record<string, string> = {
  PROMISE_TODAY: 'Promised for today',
  AUTOPAY_FAILED: 'Autopay failed',
  ABSENT: 'Was absent',
  NOT_PAID: 'Did not pay',
  PROMISE_BROKEN: 'Broke a promise',
};

/** What the branch still has to count, check or approve (87 `waiting` without the officer's own turn). */
export const waitingAtBranch = (w: ReceiptsWaiting) => ({ count: w.count.count + w.check.count + w.approve.count, amount: w.count.amount + w.check.amount + w.approve.amount });

/**
 * "Do today", the most urgent first: a refused deposit, the GRTs, what credit sent back, papers before a payout, each group that is
 * still being formed, and the customer files to finish (stages 1 to 6). Rows with nothing to do are left out by the card.
 */
export const attentionItems = (d: HomeData | null): AttentionItem[] => {
  if (!d) return [];
  const sentBackSub = d.sentBackName ? (d.counts.sentBack > 1 ? `${d.sentBackName} and ${d.counts.sentBack - 1} more` : d.sentBackName) : 'Fix and send again';
  const refused = d.cash?.refused;
  const papers = d.payoutsToDo;
  const files = d.stages.filter(s => s.step <= STEP.confirm).reduce((n, s) => n + s.count, 0);
  const firstOpen = d.stages.find(s => s.step <= STEP.confirm && s.count > 0)?.step ?? STEP.onboard;
  return [
    { icon: 'xCircle', tone: 'danger', title: refused ? `Deposit refused · ${formatMoney(refused.amount)}` : 'Deposit refused', sub: refused ? [refused.by, refused.note].filter(Boolean).join(': ') : '', count: refused ? 1 : 0, to: { route: MFI_ROUTES.CASH } },
    { icon: 'users', tone: 'info', title: 'GRT today', sub: d.grtToday.map(g => `${g.name} · ${g.center.name}`).slice(0, 2).join(' · '), count: d.grtToday.length, to: grtTarget(d) },
    // 30 Dec 2026: one lead opens it (148), more open the list (146).
    { icon: 'phone', tone: 'info', title: d.leadsToCall?.total === 1 ? 'New lead to call' : 'New leads to call', sub: (d.leadsToCall?.items ?? []).map(l => l.name).slice(0, 3).join(', '), count: d.leadsToCall?.total ?? 0, to: d.leadsToCall?.total === 1 && d.leadsToCall.items[0] ? { route: 'Staff:lead', params: { id: d.leadsToCall.items[0].id } } : { route: 'Staff:leadList' } },
    { icon: 'refresh', tone: 'warning', title: 'Sent back by credit', sub: sentBackSub, count: d.counts.sentBack, to: APPLICATIONS('sentBack') },
    // One: that customer's payout papers; more: the list (58). An older server sends no `payoutsToDo`: the count of 58.
    papers
      ? { icon: 'clipboard', tone: 'warning', title: 'Papers before the payout', sub: papers.items.map(p => p.name).slice(0, 3).join(', '), count: papers.total, to: papers.total === 1 && papers.items[0] ? { customerId: papers.items[0].customerId } : { route: MFI_ROUTES.PAYOUTS } }
      : { icon: 'clipboard', tone: 'warning', title: 'Disburse pending', sub: 'Papers to finish, or waiting for disbursement', count: d.counts.payoutsPending, to: { route: MFI_ROUTES.PAYOUTS } },
    ...(d.groupsToFinish?.items ?? []).map((g): AttentionItem => ({
      icon: 'users', tone: 'neutral', title: `Finish ${g.name}`, sub: `${g.center} · ${plural(g.members, 'member')} · ${g.status}`, count: 1, to: { route: MFI_ROUTES.GROUP, params: { groupId: g.groupId } },
    })),
    { icon: 'idcard', tone: 'warning', title: 'Customer files to finish', sub: 'Onboarding, income, application, center, group, confirmation', count: files, to: stage(firstOpen) },
  ];
};

/** Customers waiting per stage (1 to 10), the server's counts. */
export const stageCounts = (d: HomeData | null): Record<number, number> => Object.fromEntries((d?.stages ?? []).map(s => [s.step, s.count]));

/** Each stage tile opens the customers waiting in it (GET /mobile/customers?stage=). */
export const STAGE_TARGETS: Target[] = Array.from({ length: 10 }, (_, i) => stage(i + 1));

/** "10:48" today, else "22 Dec". */
export const whenText = (iso: string, now = new Date()) => {
  const d = new Date(iso);
  return d.toDateString() === now.toDateString() ? `${two(d.getHours())}:${two(d.getMinutes())}` : `${two(d.getDate())} ${MONTHS[d.getMonth()]}`;
};
