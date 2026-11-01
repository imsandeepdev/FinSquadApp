import { Role } from '../../const';
import { Candidate } from '../../AddMembers/types';
import { GrtStatus } from '../../groupStore';

export interface ViewMember {
  /** APP- id (the name for the demo groups): the key of the member's checks. */
  key: string;
  name: string;
  role: Role;
  amount: number;
  signed: boolean;
  /** Metres from the house to the meeting point (what the house photo's geo-tag reads). */
  distanceM?: number;
  /** Credit report is old; refresh before the GRT. */
  cbPending?: boolean;
}

/** Everything the Group screen shows, whether the group is a demo one or was made on the phone. */
export interface GroupModel {
  /** Value of the `group` route param the step screens (pledge, CGT, GRT) read. */
  param: string;
  name: string;
  /** Header context: "Rampur Center 04" or "Not in a center yet". */
  context: string;
  members: ViewMember[];
  cgtDone: number;
  grt: GrtStatus;
  grtSlot: string;
  approved?: { name: string; at: string };
  /** Name of the center once the group is assigned (= active). */
  center?: string;
  /** One open formation check of a demo group. */
  staleReport?: string;
  /** Extra formation checks (frequency, distance, household) next to the member count. */
  checks: { label: string; ok: boolean }[];
  /** `pledge: 'done'` handed back to the pledge screen of a demo group. */
  pledgeParam?: string;
  /** APP- ids already placed in a group: Add members does not offer them again. */
  exclude: string[];
  addMembers: (picked: Candidate[]) => void;
  /** Only groups made on the phone can drop a member. */
  removeMember?: (key: string) => void;
  assign: (centerCode: string, centerName: string) => void;
}
