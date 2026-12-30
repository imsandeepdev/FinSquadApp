/** Collection and cash helpers: ids for money saves, counted notes, call hours, promise days. */
import { formatMoney } from '../../../common/utils/format';
import type { DenominationCounts } from '../../../common/components/DenominationGrid';
import { ApiError } from '../../TypeRequest/common/apiTypes';
import { Denominations, NoteCount, MeetingAhead, MeetingMember, Meetings, OwnReceipt, ReceiptTurn } from '../../TypeRequest/collect';

/** Answers that prove nothing was saved. Every other failure may hide a saved payment. */
export const NOTHING_SAVED = [400, 404, 409];

/** 400 / 404 / 409, and 68's 502 MANDATE_CANCEL_FAILED (the Autopay was not cancelled, so no money was taken). */
export const nothingSaved = (e: ApiError) => NOTHING_SAVED.includes(e.status) || e.code === 'MANDATE_CANCEL_FAILED';

/** 8 to 64 letters, digits or dashes; new for every payment or deposit. */
export const newClientRef = () => {
  const part = () => Math.random().toString(36).slice(2, 10).padEnd(8, '0');
  return `${Date.now().toString(36)}-${part()}${part()}`;
};

export const pendingPaymentKey = (userId: number, loanId: number) => `pay.${userId}.${loanId}`;
export const pendingDepositKey = (userId: number) => `deposit.${userId}`;
export const pendingFollowupKey = (userId: number, loanId: number) => `followup.${userId}.${loanId}`;

/** How notes are counted for this answer of 60, 64 or 70: a missing key (older server) is REQUIRED; no notes to count is HIDDEN. */
export const noteCountOf = (from: { noteCount?: NoteCount; notes?: number[] }): NoteCount =>
  from.notes && !from.notes.length ? 'HIDDEN' : from.noteCount ?? 'REQUIRED';

/** The counted notes in the shape 61 and 65 take; zero counts are left out. */
export const denominationsBody = (counts: DenominationCounts): Denominations =>
  Object.fromEntries(Object.entries(counts).map(([k, v]) => [k, Number(v) || 0] as const).filter(([, n]) => n > 0));

/** The other way round, to fill the grid with a kept deposit. */
export const denominationCounts = (d: Denominations): DenominationCounts =>
  Object.fromEntries(Object.entries(d).map(([k, v]) => [k, String(v)]));

/**
 * Customers may be called from `from` to `to` (59 / 60 / 74 `contact`, lookups `limits.contact`; India time), by the phone's clock: a list
 * can stay open for hours. The hours are the server's alone: none known = no limit of the app's own.
 */
export const canCallNow = (now = new Date(), hours?: { from: string; to: string } | null) => {
  if (!hours) return true;
  const two = (n: number) => String(n).padStart(2, '0');
  const t = `${two(now.getHours())}:${two(now.getMinutes())}`;
  return t >= hours.from && t < hours.to;
};

/** 61's promise day: from tomorrow to `days` days ahead. */
export const promiseWindow = (days: number, now = new Date()) => {
  const at = (n: number) => new Date(now.getFullYear(), now.getMonth(), now.getDate() + n);
  return { min: at(1), max: at(days) };
};

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
/** "2027-01-07" -> "7 Jan 2027" ("7 Jan" with short); '' when missing. */
export const dayText = (iso: string | null | undefined, short = false) => {
  const [y, m, d] = (iso ?? '').slice(0, 10).split('-').map(Number);
  return y && m && d ? `${d} ${MONTHS[m - 1]}${short ? '' : ` ${y}`}` : '';
};

/** The day of a moment ("2026-12-22T19:30:00.000Z") on this phone, as "2026-12-23": cutting the text would give the day in UTC. */
export const localDay = (iso: string) => {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? iso : `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

/** The three amounts of a ticket, a sheet and the meeting. `none`: no running loan, say so and write no ₹0. */
export interface ThreeAmounts {
  toCollect: number;
  received: number;
  /** Without the old overdue: that is its own line. */
  left: number;
  /** The instalment day, for a meeting that is not today. */
  date: string | null;
  none: boolean;
}

const three = (received: number, left: number, date: string | null = null): ThreeAmounts =>
  ({ received, left: Math.max(0, left), toCollect: received + Math.max(0, left), date, none: false });
const fromAhead = (a: MeetingAhead | null | undefined): ThreeAmounts =>
  a ? { toCollect: a.due, received: a.received, left: a.left, date: a.date, none: false } : { toCollect: 0, received: 0, left: 0, date: null, none: true };

/** A center or a group of 69 (there `due` is collected + still owed). Today: collected + advance, and due - collected - overdue; another day: `ahead`. */
export const meetingAmounts = (m: { collected: number; due: number; overdue: number; advance?: number; ahead?: MeetingAhead | null }, today: boolean) =>
  today ? three(m.collected + (m.advance ?? 0), m.due - m.collected - m.overdue) : fromAhead(m.ahead);

/** A member of 70 (there `due` is what is still owed, overdue included). */
export const memberAmounts = (m: Pick<MeetingMember, 'due' | 'overdue' | 'paidToday' | 'advance' | 'ahead'>, today: boolean) =>
  today ? three(m.paidToday + (m.advance ?? 0), m.due - m.overdue) : fromAhead(m.ahead);

/** A group of 70, added up from its members; `late` is the old overdue. */
export const groupAmounts = (members: MeetingMember[], today: boolean) => {
  const each = members.map(m => memberAmounts(m, today));
  const sum = (f: (a: ThreeAmounts) => number) => each.reduce((n, a) => n + f(a), 0);
  return { received: sum(a => a.received), left: sum(a => a.left), toCollect: sum(a => a.toCollect), late: members.reduce((n, m) => n + m.overdue, 0), date: each.find(a => a.date)?.date ?? null, none: each.every(a => a.none) };
};

/** Collect on a member's card: the server allows it, they are not absent and something of that day is left. Older servers send no canCollect: then what is due decides. */
export const canCollectFrom = (m: MeetingMember, today: boolean) =>
  m.loanId !== null && m.status !== 'ABSENT' && (m.canCollect ?? m.due > 0) && (memberAmounts(m, today).left > 0 || m.overdue > 0);

/** After a payment: the members of the same meeting who come after this one (then round to the start) and can still pay. Receipt: "Next: name". */
export const nextToCollect = (members: MeetingMember[], after: MeetingMember, today: boolean) => {
  const i = members.indexOf(after);
  return [...members.slice(i + 1), ...members.slice(0, i)].filter(m => canCollectFrom(m, today)).map(m => ({ loanId: m.loanId as number, name: m.name }));
};

/** After closing a meeting: today's first meeting (69) that is not closed, not this center. */
export const nextMeeting = (m: Meetings | null | undefined, centerId: number) =>
  [...(m?.today ?? [])].sort((a, b) => a.time.localeCompare(b.time)).find(t => t.status !== 'CLOSED' && t.centerId !== centerId) ?? null;

/** "2027-01-02" moved by whole days (My receipts' arrows). Counted in UTC, so no clock or time zone can skip or repeat a day. */
export const shiftDay = (iso: string, days: number) => new Date(Date.parse(`${iso.slice(0, 10)}T00:00:00Z`) + days * 864e5).toISOString().slice(0, 10);

/** Whose turn a receipt is (87 `turn`). */
export const TURN_TEXT: Record<ReceiptTurn, string> = {
  DEPOSIT: 'You deposit the cash',
  COUNT: 'The branch counts it',
  CHECK: 'Collection officer checks',
  APPROVE: 'Branch manager approves',
};

export interface WayStep {
  label: string;
  state: 'done' | 'now' | 'later';
  note?: string;
}

/** The way of one receipt, from the hand of the officer to Paid. UPI is not deposited or counted: it starts at the check. */
export const receiptWay = (r: Pick<OwnReceipt, 'mode' | 'turn' | 'toDeposit' | 'collectedAt' | 'checkedBy' | 'approvedBy'>): WayStep[] => {
  const cash = r.mode === 'CASH';
  const turns: ReceiptTurn[] = cash ? ['DEPOSIT', 'COUNT', 'CHECK', 'APPROVE'] : ['CHECK', 'APPROVE'];
  // null = nothing is left to do: every step is done.
  const at = r.turn ? turns.indexOf(r.turn) : turns.length;
  const state = (i: number): WayStep['state'] => (i < at ? 'done' : i === at ? 'now' : 'later');
  const notes: Partial<Record<ReceiptTurn, string | undefined>> = {
    DEPOSIT: r.turn === 'DEPOSIT' && r.toDeposit > 0 ? `${formatMoney(r.toDeposit)} is still with you` : undefined,
    CHECK: r.checkedBy ?? undefined,
    APPROVE: r.approvedBy ?? undefined,
  };
  return [
    { label: cash ? 'You took the cash' : 'You took the UPI payment', state: 'done', note: dayText(localDay(r.collectedAt)) },
    ...turns.map((t, i) => ({ label: TURN_TEXT[t], state: state(i), note: notes[t] })),
    { label: 'It counts as Paid', state: r.turn ? 'later' : 'done' },
  ];
};

/** "09:00" -> "9 AM", "18:30" -> "6:30 PM": the call hours as the Help text says them. */
export const hourText = (hhmm: string) => {
  const [h, m] = hhmm.split(':').map(Number);
  return `${h % 12 || 12}${m ? `:${String(m).padStart(2, '0')}` : ''} ${h < 12 ? 'AM' : 'PM'}`;
};

/** One meeting as a ticket on Home and Collect: when, which center, how many paid and came, and the three amounts. */
export interface MeetingTicket {
  centerId: number;
  name: string;
  /** "10:30", or '' for a center that has no meeting planned. */
  time: string;
  /** Closed, Running now, Next, Later, Not started; for another day its date ("6 Jan"). */
  badge: string;
  /** The meeting runs now: the ticket is drawn in the brand colour. */
  running: boolean;
  sub: string;
  amounts: ThreeAmounts;
  today: boolean;
  /** Everything is in: the COLLECTED stamp. */
  collected: boolean;
}

const people = (n: number) => `${n} ${n === 1 ? 'member' : 'members'}`;

/**
 * The tickets of 69 (also inside 74): today's meetings by time, then the other centers, those with money to collect first, then
 * those without a loan (at most `others` of them). Today: Closed / Running now; of the rest the first still to come is Next,
 * the ones after it Later, and one whose time has passed without a mark Not started.
 */
export const meetingTickets = (m: Meetings | null | undefined, now = new Date(), others = 8): MeetingTicket[] => {
  if (!m) return [];
  const hhmm = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
  let nextGiven = false;
  const today = [...m.today].sort((a, b) => a.time.localeCompare(b.time)).map((t): MeetingTicket => {
    let badge = 'Later';
    if (t.status === 'CLOSED') badge = 'Closed';
    else if (t.status === 'STARTED') badge = 'Running now';
    else if (t.time.slice(0, 5) < hhmm) badge = 'Not started';
    else if (!nextGiven) {
      badge = 'Next';
      nextGiven = true;
    }
    const marked = t.present + t.absent > 0;
    return {
      centerId: t.centerId, name: t.name, time: t.time.slice(0, 5), badge, running: t.status === 'STARTED', today: true,
      sub: [t.loans ? `${t.paid} of ${t.loans} paid` : people(t.members), marked ? `${t.present} came, ${t.absent} absent` : null].filter(Boolean).join(' · '),
      amounts: t.loans || (t.advance ?? 0) > 0 ? meetingAmounts(t, true) : { toCollect: 0, received: 0, left: 0, date: null, none: true },
      collected: t.status === 'CLOSED' && t.loans > 0 && t.paid === t.loans,
    };
  });
  const rest = (m.others ?? []).map((o): MeetingTicket => {
    const amounts = meetingAmounts(o, false);
    return {
      centerId: o.centerId, name: o.name, time: o.time.slice(0, 5), badge: dayText(amounts.date ?? o.date, true), running: false, today: false,
      sub: [people(o.members), o.groups?.length ? `${o.groups.length} ${o.groups.length === 1 ? 'group' : 'groups'}` : null].filter(Boolean).join(' · '),
      amounts, collected: !amounts.none && amounts.left === 0 && amounts.received > 0,
    };
  });
  // The order of the server is kept inside each part (the soonest meeting first).
  return [...today, ...[...rest.filter(t => !t.amounts.none), ...rest.filter(t => t.amounts.none)].slice(0, others)];
};

/**
 * Collect on a group (the center sheet): on when a member can be collected from. Else why not, from the server's fields alone:
 * the first day the next instalment can be taken, or the approval it waits for. `why` null and `can` false: nothing to collect.
 */
export const groupCollect = (members: MeetingMember[], today: boolean): { can: boolean; why: string | null } => {
  if (members.some(m => canCollectFrom(m, today))) return { can: true, why: null };
  const from = members.map(m => m.collectFrom).filter((d): d is string => !!d).sort()[0];
  if (from) return { can: false, why: `Collect from ${dayText(from)}` };
  return { can: false, why: members.some(m => (m.pendingAmount ?? 0) > 0) ? 'Collect after approval' : null };
};
