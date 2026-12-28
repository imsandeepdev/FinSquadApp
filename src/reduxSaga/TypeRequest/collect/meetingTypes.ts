/** Collection · center meetings: today and the next 7 days, attendance, closing with the cash counted (69 to 72). */
import { Denominations, NoteCount } from './collectionTypes';

/** Money and attendance of one meeting, as in 69 `today` and 70. */
export interface MeetingTotals {
  /** Loans with something due today. */
  loans: number;
  /** Of those, fully paid. */
  paid: number;
  partial: number;
  /** Loans with nothing paid today. */
  notPaid?: number;
  collected: number;
  /** collected + still owed. */
  due: number;
  overdue: number;
  /** People, not loans. */
  members: number;
  present: number;
  absent: number;
  /** The first mark of the day. */
  startedAt: string | null;
  /** The meeting day: paid on an earlier day for today's instalments, not in `collected`. */
  advance?: number;
  /** Another day: the instalment day that still has something to collect. null = no running loan. */
  ahead?: MeetingAhead | null;
  /** `others`: what is still to be collected at that meeting. */
  expected?: number;
}

/** The first of the next two instalment days with something left; both in: the second one with `left` 0. `earlier`: what came for the day before it. */
export interface MeetingAhead {
  date: string;
  due: number;
  received: number;
  left: number;
  earlier?: number;
}

/** One group of a meeting in 69 (here `due` is collected + still owed, unlike 70). */
export interface MeetingGroupTotals extends MeetingTotals {
  id: number;
  name: string;
}

/** 69 `today`. */
export interface TodayMeeting extends MeetingTotals {
  centerId: number;
  name: string;
  time: string;
  date: string;
  status: 'SCHEDULED' | 'STARTED' | 'CLOSED';
  groups?: MeetingGroupTotals[];
}

/** 69 `others`: every other active center, whatever the day of its next meeting. */
export interface OtherMeeting extends MeetingTotals {
  centerId: number;
  name: string;
  date: string;
  time: string;
  groups?: MeetingGroupTotals[];
}

/** 69 `upcoming`: `note` says why the day moved. */
export interface UpcomingMeeting {
  centerId: number;
  name: string;
  date: string;
  time: string;
  note?: string | null;
}

/** 69. */
export interface Meetings {
  today: TodayMeeting[];
  upcoming: UpcomingMeeting[];
  others?: OtherMeeting[];
}

export type MeetingMemberStatus = 'PAID' | 'AUTOPAY' | 'PARTIAL' | 'ABSENT' | 'DUE' | 'NOTHING_DUE' | 'NO_LOAN';

/** One member of the meeting: a row a loan for the borrowers, and one row with `loanId` null (NO_LOAN) for a member without a running loan. Key rows by customerId. */
export interface MeetingMember {
  loanId: number | null;
  loanNo: string | null;
  customerId: number;
  name: string;
  /** Masked. */
  mobile: string;
  groupId: number;
  group: string;
  mode: 'CASH' | 'UPI' | 'AUTOPAY' | (string & {}) | null;
  /** Today's instalment and anything missed. */
  due: number;
  overdue: number;
  paidToday: number;
  /** Received, waits for the branch: show Received in place of Paid. */
  pendingAmount?: number;
  /** The next instalment, to show when nothing is due today. */
  nextDueDate?: string | null;
  nextAmount?: number | null;
  status: MeetingMemberStatus;
  /** null: not marked yet. */
  present: boolean | null;
  /** SENT: at the bank, take no money yet; FAILED: collect it here. */
  autopay?: { status: 'SENT' | 'PAID' | 'FAILED'; reason: string | null } | null;
  /** A payment may be taken now by this officer (the rule of 60). Missing (older server) = as before. */
  canCollect?: boolean;
  /** Not now: the next instalment from this day on. */
  collectFrom?: string | null;
  /** The meeting day: paid before today for today's instalment. */
  advance?: number;
  /** Another day: the instalment ahead. */
  ahead?: MeetingAhead | null;
}

export interface MeetingGroup {
  id: number;
  name: string;
  paid: number;
  due: number;
  members: MeetingMember[];
}

/** 72 has run: who closed it, the count, and what came after (`late`). */
export interface MeetingClosing {
  closedAt: string;
  closedBy: { id: number; name: string } | null;
  cashReceipts: number;
  cashCounted: number;
  reason: string | null;
  denominations: Denominations;
  late: { count: number; amount: number };
}

/** 70, also the answer of 71 and 72. */
export interface Meeting extends MeetingTotals {
  centerId: number;
  name: string;
  code: string;
  /** false: the meeting is on nextMeeting.date; nothing can be marked. */
  isToday: boolean;
  nextMeeting: { date: string; time: string; isToday: boolean } | null;
  canMark: boolean;
  /** Every member is marked, today, not closed, and the officer is the center's. */
  canClose?: boolean;
  byMode?: { cash: number; upi: number; autopay: number };
  /** The officer's own cash receipts of this center today: the count must equal it. */
  cashToCount?: number;
  /** Cash another officer took; they count it. */
  cashByOthers?: number;
  /** The notes to count: 500, 200, ... Empty when `noteCount` is HIDDEN. */
  notes?: number[];
  noteCount?: NoteCount;
  closing?: MeetingClosing | null;
  groups: MeetingGroup[];
  /** 72 only: the same count was sent again. */
  repeated?: boolean;
}

/** 88. The last 12 meetings with attendance, newest first. Not closed: `closed` false and `collected` null. */
export interface MeetingHistory {
  centerId: number;
  name: string;
  items: {
    date: string;
    present: number;
    absent: number;
    closed: boolean;
    collected: number | null;
    groups: { id: number; name: string; members: { customerId: number; name: string; present: boolean }[] }[];
  }[];
}

/** 71. Up to 200 at once. */
export interface AttendanceBody {
  members: { customerId: number; present: boolean }[];
}

/** 72. `{}` when there is no cash, and always when `noteCount` is HIDDEN (the receipts are then the cash, no reason is asked); reason (5 to 200) only when the count differs from cashToCount. */
export interface CloseMeetingBody {
  denominations: Denominations;
  reason?: string;
}
