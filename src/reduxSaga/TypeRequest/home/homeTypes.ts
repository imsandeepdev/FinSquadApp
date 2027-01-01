/** Home (74): the officer's day in one answer. The money parts are null for a role without collections:read. */
import { ContactHours, LoanPromise, Meetings, ReceiptsWaiting } from '../collect';

export type ActivityTone = 'success' | 'warning' | 'danger' | 'info' | 'neutral' | (string & {});

export interface HomeCenter {
  id: number;
  code: string;
  name: string;
  status: string;
  nextMeeting: { date: string; time: string; isToday: boolean; movedFrom?: string; note?: string } | null;
  members: number;
  groups: number;
  /** What its members owe by that meeting; null without collections:read. */
  due: number | null;
  /** Up to three names. */
  faces: string[];
  /** May be picked for "Create group" (28). */
  canCreateGroup: boolean;
}

export interface HomeActivity {
  at: string;
  actor: { id: number; name: string } | null;
  action: string;
  title: string;
  tone: ActivityTone;
  detail: string | null;
  name: string | null;
  /** Open the group, else the loan, else the customer. */
  customerId?: number | null;
  loanId?: number | null;
  groupId?: number | null;
}

/** BRANCH: the branch reminded the agent of a file (132). LEAD: a lead was given to the agent (151). */
export type NotificationKind = 'CREDIT' | 'PAYOUT' | 'PAYMENT' | 'PAPERS' | 'CASH' | 'GROUP' | 'BRANCH' | 'LEAD';

/** One line of 77: what someone else did with this officer's customer, group or cash. */
export interface AgentNotification {
  id: number;
  at: string;
  /** For the icon. */
  kind: NotificationKind | (string & {});
  tone: 'success' | 'info' | 'warning' | 'danger';
  title: string;
  name: string | null;
  detail: string | null;
  read: boolean;
  /** The screen a tap opens, with the id it needs. */
  opens?: 'APPLICATION' | 'CUSTOMER' | 'LOAN' | 'GROUP' | 'CASH' | 'LEAD' | (string & {}) | null;
  customerId?: number | null;
  loanId?: number | null;
  groupId?: number | null;
  /** Only with `opens` LEAD. */
  leadId?: number | null;
}

/** 77: the last `days` days, newest first. */
export interface NotificationList {
  unread: number;
  days: number;
  items: AgentNotification[];
}

export type FollowWhy = 'PROMISE_TODAY' | 'AUTOPAY_FAILED' | 'ABSENT' | 'NOT_PAID' | 'PROMISE_BROKEN';

export interface HomeFollow {
  loanId: number;
  customerId: number;
  name: string;
  group: string | null;
  center: string | null;
  /** null: no Call button. */
  phone: string | null;
  why: FollowWhy | (string & {});
  amount: number;
  promise: Pick<LoanPromise, 'date' | 'amount'> | null;
}

export interface HomeData {
  /** The bell's count; nothing is drawn at 0. */
  notifications?: { unread: number };
  today: string;
  updatedAt: string;
  counts: { kycPending: number; grtToday: number; withCredit: number; payoutsPending: number; sentBack: number };
  /** The first sent-back customer. */
  sentBackName: string | null;
  /** 30 Dec 2026: leads given to this agent that are still to be called. */
  leadsToCall?: { total: number; items: { id: number; name: string }[] } | null;
  /** GRTs of today, and earlier ones not held yet. */
  grtToday: { groupId: number; name: string; center: { id: number; code: string; name: string }; members: number; scheduledFor: string | null }[];
  /** The ten loan stages; the list is GET /mobile/customers?stage=. */
  stages: { step: number; label: string; count: number }[];
  /** due = collected + left. */
  collection: { collected: number; due: number; left: number; cash: number; upi: number; autopay: number } | null;
  /** `groups`: the overdue by group, the largest first; `daysLate` is the group's oldest. */
  overdue: { customers: number; amount: number; groups?: { group: string; center: string; customers: number; amount: number; daysLate: number }[] } | null;
  /** The officer's cash book of today: opening + collectedToday - depositedToday = inHand. */
  cash?: {
    inHand: number; fromEarlier: number; limit: number; overLimit: boolean;
    opening: number; collectedToday: number; depositedToday: number;
    /** Whose cash it is, the largest first. */
    groups: { group: string; center: string; customers: number; amount: number }[];
    /** The branch refused the last deposit. */
    refused: { amount: number; by: string | null; note: string | null } | null;
    waiting: ReceiptsWaiting;
  } | null;
  /** Who to call or visit today, the most pressing first, at most 20. */
  follow?: { total: number; items: HomeFollow[] } | null;
  /** Call only between from and to: never write the hours in the app. */
  contact?: Omit<ContactHours, 'open'> | null;
  /** Loans where the officer has a paper to finish (three, with the total). */
  payoutsToDo?: { total: number; items: { customerId: number; name: string; text: string }[] } | null;
  /** The officer's groups that are still being formed (three, with the total). */
  groupsToFinish?: { total: number; items: { groupId: number; name: string; center: string; members: number; status: string }[] } | null;
  paidOutToday?: { loans: number; amount: number } | null;
  promises: { today: number; broken: number } | null;
  /** Monday to Sunday; change is null when last week had nothing. */
  week: { collected: number; lastWeek: number; change: number | null; days: { date: string; collected: number; due: number }[] } | null;
  portfolio: {
    activeLoans: number;
    /** Principal only. */
    outstanding: number;
    disbursedThisMonth: { loans: number; amount: number };
    efficiency: number | null;
    efficiencyDays: number;
    efficiencyTarget: number;
    par30: number | null;
    parLimit: number;
  } | null;
  meetings: Meetings | null;
  /** The soonest meeting first. */
  centers: HomeCenter[];
  /** The last six milestones. */
  activity: HomeActivity[];
}
