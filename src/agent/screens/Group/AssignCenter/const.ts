import { CENTERS } from '../../mock';
import { centerStats } from '../../Center/const';
import { CreatedGroup } from '../groupStore';

/** Demo distance from the group's members to each center (km): the chip reads "Within 1 km" when it is under 1. */
const KM_FROM_GROUP: Record<string, number> = { 'RMP-C04': 0.4, 'KTH-C02': 0.9, 'BTP-C01': 3.1, 'SRI-C03': 5.2 };

export interface CenterOption {
  code: string;
  name: string;
  meeting: string;
  active: number;
  target: number;
  members: number;
  km: number;
  /** Why the center can not take another group (undefined = open). */
  blocked?: string;
}

/** Centers a group can join: live ones (Active or Forming); a center whose target is met is greyed with the reason. */
export const centerOptions = (created: CreatedGroup[]): CenterOption[] =>
  CENTERS.filter(c => c.status !== 'Pending sync').map(c => {
    const st = centerStats(c, created);
    return {
      code: c.code,
      name: c.name,
      meeting: c.meeting,
      active: st.active,
      target: st.target,
      members: st.members,
      km: KM_FROM_GROUP[c.code] ?? 2,
      blocked: st.active >= st.target ? `Full · ${st.active} of ${st.target} groups` : undefined,
    };
  });
