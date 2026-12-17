/** Group and center helpers: member refusals, formation checks, meeting rules. */
import { ApiError } from '../TypeRequest';
import { Group, GroupCheck, MemberProblem } from '../TypeRequest/groupTypes';

/** 31 refuses the whole call: one entry per customer that cannot join (MEMBER_NOT_READY, ...). */
export const memberProblems = (error: ApiError | null | undefined): MemberProblem[] => {
  const list = error?.details?.members;
  return Array.isArray(list) ? (list as MemberProblem[]) : [];
};

/** Formation checks not passed yet (failed first). */
export const openChecks = (group: Group | null | undefined): GroupCheck[] =>
  (group?.checks ?? []).filter(c => c.status !== 'passed').sort((a, b) => Number(b.status === 'failed') - Number(a.status === 'failed'));

/** True while the GRT is with the Branch Manager (web panel). */
export const waitingOnBranchManager = (group: Group | null | undefined) => group?.nextAction.waitingOn === 'branch_manager';

/** Members, adding, removing and roles are open only while Forming (30 also while CGT). */
export const canEditMembers = (group: Group | null | undefined) => group?.status === 'Forming';

/** A member's pledge is signed. */
export const pledgeSigned = (group: Group | null | undefined, customerId: number) =>
  !!group?.members.find(m => m.customerId === customerId)?.pledgeSigned;

/** 23: GPS must be within ±100 m. */
export const gpsAccurateEnough = (accuracyM: number | null | undefined) => accuracyM != null && accuracyM <= 100;
