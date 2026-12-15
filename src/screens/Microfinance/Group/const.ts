import { PEOPLE, Person } from '../mock';
import { STEP, TOTAL_STAGES } from '../const';

export type Role = 'Leader' | 'Secretary' | 'Member';

export interface GroupMember {
  name: string;
  role: Role;
  amount: number;
  /** Credit report is stale / being refreshed. */
  cbPending?: boolean;
}

const member = (p: Person, role: Role, cbPending?: boolean): GroupMember => ({
  name: p.name,
  role,
  amount: p.amount ?? 0,
  cbPending,
});

export const CGT_SESSIONS = 3;

/** The demo group of the group stage (5), shared by Group, GroupPledge, GrtRequest and GrtConduct. */
export const LAXMI = {
  name: 'Laxmi JLG-2',
  center: 'Rampur Center 04',
  grtSlot: 'Tue, 3 Nov · 11:00 AM',
  /** CGT sessions already done. */
  cgtDone: 3,
  /** The one formation check that is still open (Group shows it as a warning). */
  staleReport: 'KYC + CB · Geeta’s report is over 30 days old; refresh before the GRT',
  members: [
    member(PEOPLE.sunita, 'Leader'),
    member(PEOPLE.kamla, 'Secretary'),
    member(PEOPLE.rekha, 'Member'),
    member(PEOPLE.pushpa, 'Member'),
    member(PEOPLE.geeta, 'Member', true),
  ],
};

/** Durga JLG-3: still in training (CGT 2 of 3 done), the group of the CGT session screen. */
export const DURGA = {
  name: 'Durga JLG-3',
  center: 'Rampur Center 04',
  grtSlot: 'after CGT 3',
  cgtDone: 2,
  staleReport: undefined as string | undefined,
  members: [
    member(PEOPLE.meena, 'Leader'),
    member(PEOPLE.anita, 'Secretary'),
    member(PEOPLE.lalti, 'Member'),
    { name: 'Usha Rawat', role: 'Member' as Role, amount: 25000 },
    { name: 'Phoolwati', role: 'Member' as Role, amount: 20000 },
  ] as GroupMember[],
};

export type GroupKey = 'laxmi' | 'durga';
export const GROUPS = { laxmi: LAXMI, durga: DURGA };

/** Route param `group`: 'durga' or a group name from the Worklist ("Durga JLG-3"); anything else is Laxmi, the demo group. */
export const groupKey = (param?: string): GroupKey => (String(param ?? '').toLowerCase().startsWith('durga') ? 'durga' : 'laxmi');

export const MIN_GROUP_SIZE = 4;
export const MAX_GROUP_SIZE = 10;

/** GRT time slots the Branch Manager can offer: 08:00 AM to 06:00 PM. */
export const GRT_TIMES = Array.from({ length: 11 }, (_, i) => {
  const h = 8 + i;
  return `${String(h % 12 || 12).padStart(2, '0')}:00 ${h < 12 ? 'AM' : 'PM'}`;
});

/** Header subtitle of every group-stage screen: "Step 5 of 10 · Rampur Center 04". */
export const stepLine = (context: string) => `Step ${STEP.group} of ${TOTAL_STAGES} · ${context}`;

/** A GRT must fall after tomorrow and within 15 days of CGT 3: 31 Oct to 13 Nov. */
export const GRT_WINDOW = { min: new Date(2026, 9, 31), max: new Date(2026, 10, 13) };
