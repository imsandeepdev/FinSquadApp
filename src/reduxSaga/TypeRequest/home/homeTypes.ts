/** Home (74): the officer's day in one answer. The money parts are null for a role without collections:read. */
import { Meetings } from '../collect';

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

export interface HomeData {
  today: string;
  updatedAt: string;
  counts: { kycPending: number; grtToday: number; withCredit: number; payoutsPending: number; sentBack: number };
  /** The first sent-back customer. */
  sentBackName: string | null;
  /** GRTs of today, and earlier ones not held yet. */
  grtToday: { groupId: number; name: string; center: { id: number; code: string; name: string }; members: number; scheduledFor: string | null }[];
  /** The ten loan stages; the list is GET /mobile/customers?stage=. */
  stages: { step: number; label: string; count: number }[];
  /** due = collected + left. */
  collection: { collected: number; due: number; left: number; cash: number; upi: number; autopay: number } | null;
  overdue: { customers: number; amount: number } | null;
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
