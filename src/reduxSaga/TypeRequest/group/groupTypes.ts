/** Group formation: groups (27 to 30), members (31, 32), pledge (33), CGT (34), GRT request (35). */
import type { PadSignature } from '../loan';

export type GroupStatus = 'Forming' | 'CGT' | 'GRT requested' | 'GRT scheduled' | 'Active' | 'GRT failed';
export type CheckKey = 'relatives' | 'distance' | 'household' | 'pledge' | 'frequency' | 'size_roles' | 'kyc_cb';
export type CheckStatus = 'passed' | 'warning' | 'failed' | 'pending';
export type GroupNextKey = 'add_members' | 'fix_checks' | 'cgt' | 'pledge' | 'request_grt' | 'wait_grt' | 'done' | 'none';

/** One of a member's five checks (aadhaar, live_photo, distance, voter_id, credit). */
export interface MemberCheck {
  key: string;
  label: string;
  status: 'passed' | 'warning' | 'pending';
  detail: string | null;
  /** The screen of her file that completes it. */
  screen: string | null;
}

export interface GroupMember {
  customerId: number;
  name: string;
  amount: number;
  frequency: string;
  pledgeSigned: Record<string, unknown> | null;
  distanceM: number | null;
  verify?: MemberCheck[];
  /** Her loan application: Draft until she confirms the loan (KFS, 36 to 38), then it is with the credit team. */
  application?: { id: number; applicationNo: string; status: string } | null;
}

/** A customer who may join the group, or why not. Those who can come first. */
export interface Candidate {
  customerId: number;
  customerNo: string;
  name: string;
  applicationNo: string | null;
  amount: number | null;
  frequencyText: string | null;
  /** KYC done. */
  verified: boolean;
  /** Live photo to center; more than the list's maxDistanceM is a warning, not a refusal. */
  distanceM: number | null;
  canJoin: boolean;
  code: string | null;
  reason: string | null;
  /** Others of the list who cannot join together with her. */
  clashes: { customerId: number; code: string; reason: string }[];
}

export interface CandidateList {
  size: { min: number; max: number; members: number };
  /** A member living farther from the center than this gets the yellow chip (the branch's group rules). */
  maxDistanceM?: number;
  /** More than the 200 shown. */
  more: boolean;
  items: Candidate[];
}

export interface GroupCheck {
  key: CheckKey;
  label: string;
  status: CheckStatus;
  detail: string | null;
}

/** Set on the panel for the training and for the pledge. REQUIRED: before the GRT. OPTIONAL: the GRT does not wait for it. HIDDEN: nothing of it is shown. */
export type CgtMode = 'REQUIRED' | 'OPTIONAL' | 'HIDDEN';

/** One CGT session held (29 `cgt.sessions`): the group's training log. */
export interface CgtSessionRecord {
  id: number;
  sessionNo: number;
  /** Incomplete: someone was absent or a topic was missed; it is held again. */
  status: 'Done' | 'Incomplete' | (string & {});
  startedAt: string;
  endedAt: string;
  /** Topic codes of that session. */
  topics: string[];
  present: number;
  total: number;
  notes: string | null;
  conductedBy: string | null;
  /** Recorded from a test build with a made-up place. */
  testLocation?: boolean;
  /** When the form was really filled in: the Branch Manager sees it before the GRT. */
  entered?: { at: string; receivedAt?: string; offline?: boolean; warnings?: string[] } | null;
}

export interface CgtTopic {
  code: string;
  label: string;
}

export interface Group {
  id: number;
  /** Given when the GRT is passed (BAN-C01-G01). */
  code: string | null;
  name: string;
  status: GroupStatus;
  statusText: string;
  /** The group's center; its place is there for the checks the phone makes before a save (CGT distance). */
  center: { id?: number; code?: string; name?: string; latitude?: number | null; longitude?: number | null; officer?: { id?: number | string; name?: string } | null } | null;
  size: { min: number; max: number; members: number };
  members: GroupMember[];
  /** The seven formation checks. */
  checks: GroupCheck[];
  noRelativesAttested: boolean;
  /** `mode` missing (older server, data kept on the phone) = REQUIRED. */
  pledge: { mode?: CgtMode; version: string; text: { en: string; hi: string }; signed: number; total: number };
  cgt: {
    /** Set on the panel (Credit policy > Group rules). Missing (older server, data kept on the phone) = REQUIRED. */
    mode?: CgtMode;
    sessions: CgtSessionRecord[];
    done: number;
    next: number | null;
    topics: CgtTopic[];
    /** From the branch's group rules. */
    minMinutes: number;
    /** How far from the center a session may be saved, in metres. */
    maxDistanceM?: number;
    grtDueBy: string | null;
  };
  grt: {
    attempt: number;
    status: 'Requested' | 'Scheduled' | 'Passed' | 'Failed';
    proposedFor?: string | null;
    scheduledFor?: string | null;
    conductedBy?: string | null;
    memberResults?: Record<string, unknown>[] | null;
    remarks?: string | null;
  } | null;
  /** The questions of the GRT (109, 110), from the panel: never written in the app. */
  grtChecklist?: { group: { key: string; label: string; required?: boolean }[]; member: { key: string; label: string }[] };
  /** What to do next; waitingOn "branch_manager" while the GRT is with the Branch Manager. */
  nextAction: { key: GroupNextKey; text: string; waitingOn?: string };
}

/** 27: a group in its center's list; the full group is 29. */
export type GroupListItem = Pick<Group, 'id' | 'code' | 'name' | 'status' | 'statusText'> & { memberCount: number };

/** 28. */
export interface CreateGroupBody {
  name: string;
}

/** 30. While Forming or CGT. */
export interface UpdateGroupBody {
  name?: string;
  noRelativesAttested?: boolean;
}

/** 31. 4-10 members; any problem refuses the whole call (`members`). */
export interface AddMembersBody {
  customerIds: number[];
}

/** 32. reason 5-200 letters; while Forming. */
export interface RemoveMemberArgs {
  customerId: number;
  reason: string;
}

/** 33. Again = replaces. */
export interface PledgeBody extends PadSignature {
  customerId: number;
  latitude?: number;
  longitude?: number;
}

/** 34. At least cgt.minMinutes long, within 1 km of the center, one a day, up to 7 days late. */
export interface CgtBody {
  startedAt: string;
  endedAt: string;
  /** Codes of group.cgt.topics. */
  topics?: string[];
  attendance: { customerId: number; present: boolean }[];
  latitude: number;
  longitude: number;
  isMockLocation?: boolean;
  /** Debug builds only, for a simulator's made-up place: the test server takes it, the real one refuses (TEST_LOCATION). */
  testLocation?: boolean;
  notes?: string;
}

export interface CgtSessionResult {
  sessionNo: number;
  status: string;
  /** A gap of more than 7 days restarted the training at CGT 1. */
  restarted: boolean;
  message: string;
}

/** 34: the group with the session just recorded. */
export interface CgtResponse extends Group {
  session?: CgtSessionResult;
}

/** 35. From today to 15 days after CGT 3. */
export interface GrtRequestBody {
  proposedDate: string;
  proposedTime: string;
  notes?: string;
}

/** 31 refusal: one entry per customer that cannot join. */
export interface MemberProblem {
  customerId: number;
  code: string;
  message?: string;
}
