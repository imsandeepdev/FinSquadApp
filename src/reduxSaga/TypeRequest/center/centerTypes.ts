/** Village center: villages (21), centers (22 to 25), the customer's center (26). */
import type { LoanFrequency } from '../loan';

/** 21. The server sends `pincode` (the doc says `pin`). */
export interface Village {
  id: number;
  name: string;
  pincode: string;
  block?: string;
  gram_panchayat?: string;
  district?: string;
}

export type CenterStatus = 'Forming' | 'Active' | 'Inactive';

export interface CenterGroupSummary {
  id: number;
  code: string | null;
  name: string;
  status: string;
  memberCount: number;
  /** 24 only: who is in the group, and their running loan in this center (null = none). */
  members?: { customerId: number; name: string; role: string | null; loanId: number | null }[];
}

export interface Center {
  id: number;
  /** BAN-C01, made from the village. */
  code: string;
  name: string;
  status: CenterStatus;
  village: { id: number; name: string; pin?: string; pincode?: string };
  meetingPlace: string;
  landmark?: string | null;
  meetingFrequency: LoanFrequency;
  /** 1 = Monday ... 6 = Saturday. */
  meetingDay: number;
  meetingTime: string;
  weekOfMonth?: number | null;
  meetingAnchorDate?: string | null;
  /** "Wednesday · 10:00 · Weekly". */
  schedule: string;
  distanceFromBranchKm?: number;
  /** More than 25 km: a note only. */
  farFromBranch?: boolean;
  officer: { id: number; name: string } | null;
  groupCount: number;
  /** Groups that passed the GRT. */
  activeGroupCount?: number;
  targetGroups?: number;
  /** Leader of the first group that passed its GRT. */
  leader?: { customerId: number; name: string; mobile?: string } | null;
  memberCount: number;
  latitude?: number;
  longitude?: number;
  gpsAccuracyM?: number;
  /** The place came from a test build, not from GPS. */
  testLocation?: boolean;
  /** When the center became Active (its first group passed the GRT). */
  formedOn?: string | null;
  /** Moved off a holiday or Sunday, with a note. */
  nextMeeting: { date: string; time: string; isToday?: boolean; movedFrom?: string; note?: string } | null;
  groups?: CenterGroupSummary[];
}

/**
 * 23 / 25. GPS within ±100 m. Meetings Monday-Saturday, 08:00-18:00 in 30-minute steps.
 * MONTHLY needs weekOfMonth 1-4; FORTNIGHTLY needs meetingAnchorDate (first meeting, on the meeting day).
 */
export interface CenterBody {
  name: string;
  villageId: number;
  meetingPlace: string;
  landmark?: string;
  meetingFrequency: LoanFrequency;
  meetingDay: number;
  meetingTime: string;
  weekOfMonth?: number;
  meetingAnchorDate?: string;
  latitude: number;
  longitude: number;
  gpsAccuracyM?: number;
  isMockLocation?: boolean;
  /** Debug builds only, for a simulator's made-up place: the test server takes it, the real one refuses (TEST_LOCATION). */
  testLocation?: boolean;
  /** 1-8, default 4. */
  targetGroups?: number;
}

export interface CenterQuery {
  q?: string;
  status?: CenterStatus;
}

export interface ListResponse<T> {
  items: T[];
}
