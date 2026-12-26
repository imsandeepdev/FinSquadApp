/** Group and center helpers: member refusals, formation checks, meeting rules. */
import { ApiError } from '../../TypeRequest/common/apiTypes';
import { Center } from '../../TypeRequest/center/centerTypes';
import { CgtMode, Group, GroupCheck, MemberProblem } from '../../TypeRequest/group/groupTypes';
import { LoanFrequency } from '../../TypeRequest/loan';
import { errorList } from '../common/apiHelper';

/** 31 refuses the whole call: one entry per customer that cannot join (MEMBER_NOT_READY, ...). */
export const memberProblems = (error: ApiError | null | undefined) => errorList<MemberProblem>(error, 'members');

/** Formation checks not passed yet (failed first). */
export const openChecks = (group: Group | null | undefined): GroupCheck[] =>
  (group?.checks ?? []).filter(c => c.status !== 'passed').sort((a, b) => Number(b.status === 'failed') - Number(a.status === 'failed'));

/** True while the GRT is with the Branch Manager (web panel). */
export const waitingOnBranchManager = (group: Group | null | undefined) => group?.nextAction.waitingOn === 'branch_manager';

/** Members, adding, removing and roles are open only while Forming (30 also while CGT). */
export const canEditMembers = (group: Group | null | undefined) => group?.status === 'Forming';

/** How the branch runs the training (29 `cgt.mode`); a group that does not say is REQUIRED. */
export const cgtMode = (group: Group | null | undefined): CgtMode => group?.cgt.mode ?? 'REQUIRED';

/** A member's pledge is signed. */
export const pledgeSigned = (group: Group | null | undefined, customerId: number) =>
  !!group?.members.find(m => m.customerId === customerId)?.pledgeSigned;

/** 23: GPS must be within ±100 m. */
export const gpsAccurateEnough = (accuracyM: number | null | undefined) => accuracyM != null && accuracyM <= 100;

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const NTH = ['1st', '2nd', '3rd', '4th'];

/** "WEEKLY" -> "Weekly". */
export const frequencyLabel = (f: LoanFrequency) => f.charAt(0) + f.slice(1).toLowerCase();

/** "2nd Wednesday · 10:00 · Monthly", built here because the server's `schedule` can come cut short ("We"). */
export const meetingLine = (c: Pick<Center, 'meetingDay' | 'meetingTime' | 'meetingFrequency' | 'weekOfMonth'>) =>
  [
    `${c.meetingFrequency === 'MONTHLY' && c.weekOfMonth ? `${NTH[c.weekOfMonth - 1]} ` : ''}${DAYS[c.meetingDay - 1] ?? ''}`,
    c.meetingTime,
    frequencyLabel(c.meetingFrequency),
  ].join(' · ');

/** 25 keeps the meeting frequency once one of the center's groups has started its training. */
export const frequencyFixed = (c: Center | null | undefined) => !!c?.activeGroupCount || !!c?.groups?.some(g => g.status !== 'Forming');
