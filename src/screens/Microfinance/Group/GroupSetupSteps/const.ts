import { CGT_SESSIONS, GROUPS, GroupKey, MIN_GROUP_SIZE } from '../const';
import { SIGNED_BY_GROUP } from '../GroupPledge/const';
import type { GrtStatus } from '../groupStore';

/** The official "Group setup" sequence, in order. The center comes last: only an approved group joins one. */
export type StepId = 'name' | 'members' | 'verify' | 'roles' | 'pledge' | 'training' | 'test' | 'center';
export type StepState = 'done' | 'now' | 'open' | 'locked';

export const STEP_COUNT = 8;
export const STEP_IDS: StepId[] = ['name', 'members', 'verify', 'roles', 'pledge', 'training', 'test', 'center'];

/** Plain name of each step, used in lines like "Step 3 of 8 · Verify members". */
export const STEP_TITLES: Record<StepId, string> = {
  name: 'Name the group',
  members: 'Add members (4 to 10)',
  verify: 'Verify every member',
  roles: 'Choose Leader and Secretary',
  pledge: 'Members sign the pledge',
  training: 'Three training sessions (CGT 1–3)',
  test: 'Branch Manager’s group test (GRT) and approval',
  center: 'Assign the approved group to a center',
};

export const STEP_SHORT: Record<StepId, string> = {
  name: 'Name', members: 'Members', verify: 'Verify', roles: 'Roles', pledge: 'Pledge', training: 'CGT', test: 'BM test', center: 'Center',
};

/** What a group looks like right now: everything the steps are computed from. */
export interface SetupFacts {
  size: number;
  /** Members with all five checks done. */
  verified: number;
  hasRoles: boolean;
  signed: number;
  cgtDone: number;
  grt: GrtStatus;
  approved: boolean;
  assigned: boolean;
}

export interface SetupStep {
  id: StepId;
  state: StepState;
  /** Why it is locked, as the end of "Locked · …". */
  why?: string;
}

export const isReady = (f: SetupFacts) =>
  f.size >= MIN_GROUP_SIZE && f.verified >= f.size && f.signed >= f.size && f.cgtDone >= CGT_SESSIONS;

/** Why the group can not go to the Branch Manager yet (first reason only); undefined = ready. */
export const notReadyReason = (f: SetupFacts) =>
  f.size < MIN_GROUP_SIZE
    ? `Add ${MIN_GROUP_SIZE - f.size} more member${MIN_GROUP_SIZE - f.size === 1 ? '' : 's'} first`
    : f.verified < f.size
      ? `Verify all members first: ${f.size - f.verified} left`
      : f.signed < f.size
        ? `Collect the pledge first: ${f.size - f.signed} left`
        : f.cgtDone < CGT_SESSIONS
          ? `Finish training first: CGT ${f.cgtDone} of ${CGT_SESSIONS}`
          : undefined;

export const setupSteps = (f: SetupFacts): SetupStep[] => {
  const pledgeDone = f.size >= MIN_GROUP_SIZE && f.signed >= f.size;
  const done: Record<StepId, boolean> = {
    name: true,
    members: f.size >= MIN_GROUP_SIZE,
    verify: f.size >= MIN_GROUP_SIZE && f.verified >= f.size,
    roles: f.hasRoles,
    pledge: pledgeDone,
    training: f.cgtDone >= CGT_SESSIONS,
    test: f.approved,
    center: f.assigned,
  };
  let now = STEP_IDS.find(id => !done[id]);
  // A group already in training keeps training until CGT 3, then collects the pledge.
  if (now === 'pledge' && f.cgtDone > 0 && !done.training && f.signed === 0) now = 'training';

  const waiting = f.grt === 'requested' || f.grt === 'passed';
  const why: Partial<Record<StepId, string | undefined>> = {
    pledge: f.size < MIN_GROUP_SIZE ? 'add members first' : undefined,
    training: f.size < MIN_GROUP_SIZE ? 'add members first' : !pledgeDone && f.cgtDone === 0 ? 'sign the pledge first' : undefined,
    test: f.grt === 'none' || f.grt === 'failed' ? notReadyReason(f)?.replace(/^(\w)/, c => c.toLowerCase()) : undefined,
    center: f.approved ? undefined : waiting ? 'waiting for the Branch Manager’s approval' : 'the Branch Manager must approve the group first',
  };
  return STEP_IDS.map(id => ({
    id,
    state: done[id] ? 'done' : id === now ? 'now' : why[id] ? 'locked' : 'open',
    why: done[id] ? undefined : why[id],
  }));
};

/** What the current step asks for, in a few words. */
const nowText = (id: StepId, f: SetupFacts) =>
  id === 'training'
    ? `Training · CGT ${Math.min(f.cgtDone + 1, CGT_SESSIONS)} of ${CGT_SESSIONS}`
    : id === 'test'
      ? f.grt === 'requested'
        ? 'Waiting for the Branch Manager'
        : f.grt === 'passed'
          ? 'Waiting for approval'
          : f.grt === 'failed'
            ? 'Group test not passed · ask again'
            : 'Send to the Branch Manager'
      : id === 'verify'
        ? `Verify members · ${f.size - f.verified} left`
        : id === 'pledge'
          ? 'Collect pledge signatures'
          : id === 'members'
            ? 'Add members'
            : id === 'center'
              ? 'Assign to a center'
              : STEP_TITLES[id];

export const currentStep = (f: SetupFacts) => setupSteps(f).find(s => s.state === 'now');

/** "Step 3 of 8"; a finished group reads "All steps done". */
export const stepNumber = (f: SetupFacts) => {
  const now = currentStep(f);
  return now ? `Step ${STEP_IDS.indexOf(now.id) + 1} of ${STEP_COUNT}` : 'All steps done';
};

/** What the group is asked to do now: "Verify members · 2 left". */
export const stepText = (f: SetupFacts) => {
  const now = currentStep(f);
  return now ? nowText(now.id, f) : 'Active in a center';
};

/** "Step 3 of 8 · Verify members · 2 left" */
export const setupLine = (f: SetupFacts) => `${stepNumber(f)} · ${stepText(f)}`;

const demoFacts = (key: GroupKey): SetupFacts => {
  const g = GROUPS[key];
  const size = g.members.length;
  return { size, verified: size, hasRoles: true, signed: Object.keys(SIGNED_BY_GROUP[key]).length, cgtDone: g.cgtDone, grt: 'none', approved: false, assigned: false };
};

/** Setup facts of the two demo groups at their starting point (Laxmi: pledge 4 of 5; Durga: CGT 2 of 3). */
export const DEMO_FACTS: Record<GroupKey, SetupFacts> = {
  laxmi: demoFacts('laxmi'),
  durga: demoFacts('durga'),
};
