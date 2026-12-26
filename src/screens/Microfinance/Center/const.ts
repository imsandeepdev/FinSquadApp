import { IconName } from '../../../components';
import { ToneName } from '../../../res/colors/theme.types';
import { MFI_ROUTES } from '../../../utils/const';
import { CenterInfo, OFFICER, PEOPLE } from '../mock';
import { DEMO_FACTS, SetupFacts } from '../Group/GroupSetupSteps/const';
import type { CreatedGroup } from '../Group/groupStore';

/** Rampur Center 04 (RMP-C04): the centre of the demo story, shared by the form and the detail screen. */
export const RAMPUR = {
  code: 'RMP-C04',
  name: 'Rampur Center 04',
  village: 'Rampur',
  place: 'Panchayat bhawan verandah',
  landmark: 'Opposite primary school',
  meetingLine: 'Monthly · 2nd Tuesday · 10:00 AM',
  leader: PEOPLE.sunita,
  officer: OFFICER.name,
  distanceKm: 6.2,
  members: 20,
  /** The group the primary action of the detail screen opens. */
  focusGroup: 'Laxmi JLG-2',
  /** Branch holiday shift of the next meeting (M25). */
  nextMeeting: { from: 'Tue 10 Nov', to: 'Wed 11 Nov' },
};

export interface CenterGroup {
  name: string;
  subtitle: string;
  chip: { label: string; tone: ToneName; icon: IconName };
  /** Opens this screen when tapped (only the groups that have a screen in the story). */
  route?: keyof typeof MFI_ROUTES;
  params?: object;
  /** Approved by the Branch Manager and assigned: the group meets in this center. The others wait for approval. */
  active: boolean;
  /** Where a waiting group is in its 8 setup steps. */
  setup?: SetupFacts;
}

export const CENTER_GROUPS: CenterGroup[] = [
  { name: 'Laxmi JLG-1', subtitle: 'Active · 5 members', chip: { label: 'GRT ✓', tone: 'success', icon: 'shieldCheck' }, active: true },
  { name: 'Ganga JLG-4', subtitle: 'Active · 5 members', chip: { label: 'GRT ✓', tone: 'success', icon: 'shieldCheck' }, active: true },
  { name: 'Laxmi JLG-2', subtitle: '5 members', chip: { label: 'Waiting', tone: 'warning', icon: 'clock' }, route: 'GROUP', params: { group: 'laxmi' }, active: false, setup: DEMO_FACTS.laxmi },
  { name: 'Durga JLG-3', subtitle: '5 members', chip: { label: 'Waiting', tone: 'info', icon: 'activity' }, route: 'GROUP', params: { group: 'durga' }, active: false, setup: DEMO_FACTS.durga },
];

/**
 * Groups of a center as the Centers list and the detail screen count them: active ones (the demo ones plus approved groups
 * assigned on this phone) and waiting ones (not approved yet; a created group counts here when it was started from this center).
 * `target` stays a target: more active groups than that reads "over target".
 */
export const centerStats = (c: CenterInfo, created: CreatedGroup[]) => {
  const [shown, target] = c.groups.split(' of ').map(Number);
  const waitingDemo = c.code === RAMPUR.code ? CENTER_GROUPS.filter(g => !g.active).length : 0;
  const assigned = created.filter(g => g.centerCode === c.code);
  return {
    active: shown - waitingDemo + assigned.length,
    waiting: waitingDemo + created.filter(g => !g.centerCode && g.plannedCenter === c.code).length,
    target,
    members: c.members - waitingDemo * 5 + assigned.reduce((n, g) => n + g.members.length, 0),
  };
};
