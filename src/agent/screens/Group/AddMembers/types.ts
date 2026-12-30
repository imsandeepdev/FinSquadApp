import type { Verification } from '../verification';

export type Frequency = 'Monthly' | 'Weekly';

export interface Candidate {
  appId: string;
  name: string;
  amount?: number;
  /** Distance to the group's meeting point, in metres. */
  distanceM?: number;
  frequency?: Frequency;
  /** Name of the existing member this person shares a household with. */
  sameHouseholdAs?: string;
  /** Name of the group this person already belongs to (a person is in one group only). */
  inGroup?: string;
  /** Checks already done; missing = all five done. */
  verification?: Verification;
}
