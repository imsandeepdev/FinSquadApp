import { IconName } from '../../../../components';
import { ToneName } from '../../../../res/colors/theme.types';
import { MFI_ROUTES } from '../../../../utils/const';
import { formatINR, formatMoney } from '../../../../utils/format';
import { HomeParts } from '../../../../reduxSaga/Slice/home/homeSlice';
import { Center } from '../../../../reduxSaga/TypeRequest/center/centerTypes';
import { Collections } from '../../../../reduxSaga/TypeRequest/collect';
import { CustomerListItem } from '../../../../reduxSaga/TypeRequest/customers/customersTypes';
import { AttentionItem, Target } from './const';
import { STEP, TABS } from '../../const';

/** Home's numbers and rows from the server's answers. A part that is not there yet gives null ("–"), never 0. */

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
export const meetingText = (c: Center) => {
  const m = c.nextMeeting;
  if (!m) return 'No meeting planned';
  const d = new Date(`${m.date}T00:00:00`);
  return `${m.isToday ? 'Today' : `${WEEK_DAYS[d.getDay()]}, ${two(d.getDate())} ${MONTHS[d.getMonth()]}`} · ${clockText(m.time)}`;
};

const plural = (n: number, one: string) => `${n} ${one}${n === 1 ? '' : 's'}`;
export const groupsAndMembers = (c: Center) => `${plural(c.groupCount ?? 0, 'group')} · ${plural(c.memberCount ?? 0, 'member')}`;

const running = (centers: Center[] | null) =>
  (centers ?? []).filter(c => c.status !== 'Inactive' && c.nextMeeting).sort((a, b) => meetingKey(a).localeCompare(meetingKey(b)));
const meetingKey = (c: Center) => `${c.nextMeeting!.date} ${c.nextMeeting!.time}`;

/** Today's center meetings by time; `passed` = its time is over. */
export const meetingsToday = (centers: Center[] | null, now: Date) => {
  const time = `${two(now.getHours())}:${two(now.getMinutes())}`;
  return running(centers).filter(c => c.nextMeeting!.isToday).map(c => ({ center: c, passed: c.nextMeeting!.time < time }));
};

/** The meeting the officer goes to next: the first one of today that is still to come, else the first later one. */
export const nextMeeting = (centers: Center[] | null, now: Date): Center | undefined => {
  const passed = new Set(meetingsToday(centers, now).filter(m => m.passed).map(m => m.center.id));
  return running(centers).find(c => !passed.has(c.id));
};

/** Not yet through onboarding: no application, and not stopped by the credit check. */
const onboarding = (i: CustomerListItem) => !i.application && i.step === STEP.onboard && i.chip.tone !== 'danger';

const toCollect = (c: Collections) => c.items.filter(i => i.overdue + i.dueToday > 0).length;
const APPLICATIONS = (status: string): Target => ({ tab: TABS.CUSTOMERS, params: { segment: 'applications', status } });
const OVERDUE: Target = { tab: TABS.COLLECT, params: { view: 'overdue' } };

export interface HeroStat {
  label: string;
  /** Null: not known. */
  value: number | null;
  /** There are more than counted (only the newest customers are read). */
  more?: boolean;
  icon: IconName;
  tone: ToneName;
  to: Target;
}

export const heroStats = (h: HomeParts, now: Date): HeroStat[] => [
  { label: 'KYC pending', value: h.customers && h.customers.items.filter(onboarding).length, more: h.customers?.more, icon: 'idcard', tone: 'info', to: { tab: TABS.CUSTOMERS, params: { segment: 'onboarding' } } },
  { label: 'Center meetings today', value: h.centers && meetingsToday(h.centers, now).length, icon: 'calendar', tone: 'success', to: { tab: TABS.CENTERS, params: { filter: 'today' } } },
  { label: 'Awaiting credit approval', value: h.applications && h.applications.submitted, icon: 'hourglass', tone: 'review', to: APPLICATIONS('submitted') },
  { label: 'Disbursements pending', value: h.payouts && h.payouts.counts.pending, icon: 'banknote', tone: 'warning', to: { route: MFI_ROUTES.PAYOUTS } },
];

/** Most urgent first; rows with nothing to do are left out by the card. */
export const attentionItems = (h: HomeParts, now: Date): AttentionItem[] => {
  const papers = (h.payouts?.items ?? []).filter(p => p.owner === 'officer');
  const today = meetingsToday(h.centers, now).filter(m => !m.passed);
  const kyc = (h.customers?.items ?? []).filter(onboarding);
  const c = h.collections;
  return [
    { icon: 'refresh', tone: 'warning', title: 'Sent back by credit', sub: 'Fix and send again', count: h.applications?.sentBack ?? 0, to: APPLICATIONS('sentBack') },
    { icon: 'clipboard', tone: 'warning', title: 'Payout papers to finish', sub: papers.map(p => p.name).slice(0, 2).join(' · '), count: papers.length, to: { route: MFI_ROUTES.PAYOUTS } },
    { icon: 'alert', tone: 'danger', title: 'Overdue', sub: c ? `${plural(c.counts.overdue, 'loan')} · ${formatMoney(c.summary.overdue)}` : '', count: c?.counts.overdue ?? 0, to: OVERDUE },
    { icon: 'calendar', tone: 'info', title: 'Center meetings today', sub: today.map(m => `${m.center.name} ${m.center.nextMeeting!.time}`).slice(0, 2).join(' · '), count: today.length, to: { tab: TABS.CENTERS, params: { filter: 'today' } } },
    { icon: 'idcard', tone: 'warning', title: 'KYC pending', sub: kyc.map(i => i.name).slice(0, 2).join(' · '), count: kyc.length, to: { tab: TABS.CUSTOMERS, params: { segment: 'onboarding' } } },
    { icon: 'banknote', tone: 'success', title: 'Track the payouts', sub: 'Loans the credit team approved', count: h.applications?.sanctioned ?? 0, to: { route: MFI_ROUTES.PAYOUTS } },
  ];
};

/** Open work per stage (badges on the lifecycle icons and in the journey guide). Stages 2 to 6 need every customer, so not when some were left out. */
export const stageCounts = (h: HomeParts): Record<number, number> => {
  const items = h.customers?.items ?? [];
  const drafts = h.customers?.more ? [] : items.filter(i => i.application?.status === 'Draft');
  const at = (step: number) => drafts.filter(i => i.step === step).length;
  const officer = (h.payouts?.items ?? []).filter(p => p.owner === 'officer').length;
  return {
    [STEP.onboard]: items.filter(onboarding).length,
    [STEP.income]: at(STEP.income),
    [STEP.apply]: at(STEP.apply),
    [STEP.center]: at(STEP.center),
    [STEP.group]: at(STEP.group),
    [STEP.confirm]: at(STEP.confirm),
    [STEP.approval]: h.applications?.submitted ?? 0,
    [STEP.predisb]: officer,
    [STEP.disburse]: (h.payouts?.counts.pending ?? 0) - officer,
    [STEP.repay]: h.collections ? toCollect(h.collections) : 0,
  };
};

/** Where each stage (1 to 10) goes: the list where its customers wait. */
export const STAGE_TARGETS: Target[] = [
  { route: MFI_ROUTES.NEW_CUSTOMER },
  APPLICATIONS('draft'),
  APPLICATIONS('draft'),
  { tab: TABS.CENTERS },
  { tab: TABS.CENTERS },
  APPLICATIONS('draft'),
  APPLICATIONS('submitted'),
  { route: MFI_ROUTES.PAYOUTS },
  { route: MFI_ROUTES.PAYOUTS },
  { tab: TABS.COLLECT },
];

/** What comes due on each of the next 7 days, today first: the next instalment of every loan. */
export const weekAhead = (c: Collections) => {
  const start = Date.parse(`${c.today}T00:00:00Z`);
  return Array.from({ length: 7 }, (_, n) => {
    const d = new Date(start + n * 86400000);
    const date = d.toISOString().slice(0, 10);
    const due = c.items.filter(i => i.nextDueDate === date);
    return {
      day: WEEK_DAYS[d.getUTCDay()],
      today: n === 0,
      amount: n === 0 ? c.summary.dueToday : due.reduce((sum, i) => sum + (i.nextAmount ?? 0), 0),
      loans: n === 0 ? c.items.filter(i => i.dueToday > 0).length : due.length,
    };
  });
};

/** The customers worked on last, newest first. */
export const recentCustomers = (h: HomeParts) =>
  [...(h.customers?.items ?? [])].sort((a, b) => (b.lastActivityAt ?? '').localeCompare(a.lastActivityAt ?? '')).slice(0, 5);

/** "₹38.2 L" from one lakh on, the exact amount below. */
export const shortMoney = (n: number) => (n >= 100000 ? `₹${(n / 100000).toFixed(1)} L` : formatINR(n));
