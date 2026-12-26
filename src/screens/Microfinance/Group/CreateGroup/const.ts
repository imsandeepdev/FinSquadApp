import { CENTERS, PEOPLE } from '../../mock';
import { CENTER_GROUPS } from '../../Center/const';
import { CANDIDATES, GROUP_FREQUENCY, isTooFar, isWrongFrequency } from '../AddMembers/const';
import { Candidate } from '../AddMembers/types';
import { MAX_GROUP_SIZE, MIN_GROUP_SIZE } from '../const';
import { CreatedGroup } from '../groupStore';

export const PARTS = ['Name', 'Members', 'Roles'];

/** Route param `centerCode`: the center the group is planned for (a hint; the group joins it only after approval). */
export const plannedCenterOf = (code?: string) => CENTERS.find(c => c.code === code);

/** Two suggested prefixes; the number is the next free one in the center. */
const NAME_PREFIXES = ['Laxmi', 'Durga'];

/** Names already taken: the groups of the branch (Rampur's are in Center/const) plus the ones created on this phone. */
export const usedNames = (created: CreatedGroup[]) => [...CENTER_GROUPS.map(g => g.name), ...created.map(g => g.name)];

/** "Laxmi JLG-5", "Durga JLG-6": numbers continue after the highest one used. */
export const suggestNames = (used: string[]) => {
  const next = Math.max(0, ...used.map(n => Number(/JLG-(\d+)$/.exec(n)?.[1] ?? 0))) + 1;
  return NAME_PREFIXES.map((p, i) => `${p} JLG-${next + i}`);
};

export const nameError = (name: string, used: string[]) =>
  !name.trim()
    ? 'Enter a group name'
    : used.some(u => u.toLowerCase() === name.trim().toLowerCase())
      ? `${name.trim()} is already used by another group`
      : undefined;

const groupOf = (appId: string) => Object.values(PEOPLE).find(p => p.appId === appId)?.group;

/** Customers who finished onboarding, each marked with the group they already belong to (a demo group from PEOPLE, or one created on this phone). */
export const readyCustomers = (created: CreatedGroup[]): Candidate[] =>
  CANDIDATES.map(c => ({
    ...c,
    inGroup: created.find(g => g.members.some(m => m.appId === c.appId))?.name ?? groupOf(c.appId),
  }));

export const ROLE_HELP = {
  Leader: 'Speaks for the group, brings everyone to the meeting and follows up when an instalment is late.',
  Secretary: 'Keeps the attendance, the meeting notes and the group’s papers.',
} as const;

/** The four formation rules, evaluated on the people picked. */
export const formationChecks = (picked: Candidate[]) => [
  { label: `${picked.length} members · a group needs ${MIN_GROUP_SIZE} to ${MAX_GROUP_SIZE}`, ok: picked.length >= MIN_GROUP_SIZE && picked.length <= MAX_GROUP_SIZE },
  { label: `Everyone repays ${GROUP_FREQUENCY}`, ok: picked.every(c => !isWrongFrequency(c)) },
  { label: 'Everyone lives within 1 km', ok: picked.every(c => !isTooFar(c)) },
  { label: 'One member per household', ok: picked.every(c => !c.sameHouseholdAs) },
];
