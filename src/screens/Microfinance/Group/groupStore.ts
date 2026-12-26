import { useSyncExternalStore } from 'react';
import { CANDIDATES } from './AddMembers/const';
import { Role } from './const';
import type { SetupFacts } from './GroupSetupSteps/const';
import { FULL, Verification, isVerified } from './verification';

export interface CreatedMember {
  name: string;
  appId: string;
  amount: number;
  role: Role;
  /** Signed the group pledge. */
  signed?: boolean;
}

export type GrtStatus = 'none' | 'requested' | 'passed' | 'failed';

/**
 * A group made on the phone with "Create group"; the demo groups (Laxmi, Durga) live in const.ts.
 * A group joins no center until the Branch Manager approves it (step 8 assigns it).
 */
export interface CreatedGroup {
  id: string;
  name: string;
  /** Center the officer had in mind (a hint only): the group is not in it until `centerCode` is set. */
  plannedCenter?: string;
  /** Set when the approved group is assigned to a center. */
  centerCode?: string;
  members: CreatedMember[];
  /** Members who have signed the group pledge so far. */
  pledgeSigned: number;
  /** Training sessions (CGT) finished, 0-3. */
  cgtDone: number;
  grt: GrtStatus;
  /** Day (DD/MM/YYYY) and time the officer asked the Branch Manager for. */
  grtDate?: string;
  grtTime?: string;
  /** Branch Manager's approval after a passed GRT. */
  approvedBy?: { name: string; at: string };
  status: 'Forming' | 'Active';
}

// Module-level on purpose: no backend in the demo, and every screen must see the same groups.
let groups: CreatedGroup[] = [];
/** Checks done per customer (key = APP- id, or the name for the demo groups); customers not listed start from their candidate record. */
let verifications: Record<string, Verification> = {};
const listeners = new Set<() => void>();

const notify = () => listeners.forEach(l => l());
const set = (next: CreatedGroup[]) => {
  groups = next;
  notify();
};

export const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

export const getCreatedGroups = () => groups;
export const getCreatedGroup = (id?: string) => groups.find(g => g.id === id);

export const getVerification = (key: string): Verification =>
  verifications[key] ?? CANDIDATES.find(c => c.appId === key)?.verification ?? FULL;
export const setVerification = (key: string, patch: Partial<Verification>) => {
  verifications = { ...verifications, [key]: { ...getVerification(key), ...patch } };
  notify();
};

/** Where a group made on the phone is in its 8 setup steps. */
export const createdFacts = (g: CreatedGroup): SetupFacts => ({
  size: g.members.length,
  verified: g.members.filter(m => isVerified(getVerification(m.appId))).length,
  hasRoles: ['Leader', 'Secretary'].every(r => g.members.some(m => m.role === r)),
  signed: g.pledgeSigned,
  cgtDone: g.cgtDone,
  grt: g.grt,
  approved: !!g.approvedBy,
  assigned: !!g.centerCode,
});

export const createGroup = (g: Pick<CreatedGroup, 'name' | 'members'> & { plannedCenter?: string }) => {
  const id = `new-${groups.length + 1}`;
  set([...groups, { ...g, id, pledgeSigned: 0, cgtDone: 0, grt: 'none', status: 'Forming' }]);
  return id;
};

const update = (id: string, patch: (g: CreatedGroup) => Partial<CreatedGroup>) =>
  set(
    groups.map(g => {
      if (g.id !== id) return g;
      const next = { ...g, ...patch(g) };
      return { ...next, pledgeSigned: next.members.filter(m => m.signed).length };
    }),
  );

export const addMembersTo = (id: string, added: CreatedMember[]) => update(id, g => ({ members: [...g.members, ...added] }));
export const removeMember = (id: string, appId: string) => update(id, g => ({ members: g.members.filter(m => m.appId !== appId) }));
/** Signs the given member, or the first one who has not signed. */
export const signPledge = (id: string, appId?: string) =>
  update(id, g => {
    const who = appId ?? g.members.find(m => !m.signed)?.appId;
    return { members: g.members.map(m => (m.appId === who ? { ...m, signed: true } : m)) };
  });
export const completeCgt = (id: string, no: number) => update(id, g => ({ cgtDone: Math.max(g.cgtDone, no) }));
export const requestGrt = (id: string, date: string, time: string) => update(id, () => ({ grt: 'requested', grtDate: date, grtTime: time }));
export const resolveGrt = (id: string, passed: boolean) => update(id, () => ({ grt: passed ? 'passed' : 'failed' }));
export const approveGroup = (id: string, by: { name: string; at: string }) => update(id, () => ({ approvedBy: by }));
export const assignCenter = (id: string, centerCode: string) => update(id, () => ({ centerCode, status: 'Active' }));

/** Tests only: start from no created groups. */
export const resetCreatedGroups = () => {
  verifications = {};
  set([]);
};

export const useCreatedGroups = () => useSyncExternalStore(subscribe, getCreatedGroups);
const getVerifications = () => verifications;
/** Re-renders when any check changes; read values with `getVerification`. */
export const useVerifications = () => useSyncExternalStore(subscribe, getVerifications);
