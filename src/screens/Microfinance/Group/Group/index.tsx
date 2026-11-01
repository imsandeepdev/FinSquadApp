import React, { useState } from 'react';
import { useRoute } from '@react-navigation/native';
import { BRANCH_MANAGER } from '../../mock';
import { useToast } from '../../../../utils/provider/toastProvider';
import { Candidate } from '../AddMembers/types';
import { GROUPS, groupKey } from '../const';
import { SIGNED_BY_GROUP } from '../GroupPledge/const';
import { getCreatedGroup } from '../groupStore';
import { ALWAYS_OK } from './const';
import CreatedGroupView from './CreatedGroupView';
import GroupView from './GroupView';
import { GroupModel, ViewMember } from './GroupView/types';

/**
 * Group formation (stage 4). Route params, all optional:
 *  - `group`: 'laxmi' (default: CGT done, pledge 4 of 5) or 'durga' (training, CGT 2 of 3). Worklist group names work too.
 *    The id of a group made with "Create group" shows that group instead (see CreatedGroupView).
 *  - `cgtDone`, `pledge: 'done'`, `grt: 'requested' | 'passed'`: progress handed back by the screens that finish a step.
 * A demo group whose GRT passed counts as approved and already assigned to its center (the demo has no separate approval step).
 */
const DemoGroup: React.FC = () => {
  const params = useRoute<any>().params ?? {};
  const toast = useToast();
  const key = groupKey(params.group);
  const g = GROUPS[key];
  // People added from the sheet live in this screen only: the demo groups are fixed.
  const [added, setAdded] = useState<Omit<ViewMember, 'signed'>[]>([]);

  const grt: 'none' | 'requested' | 'passed' = params.grt ?? 'none';
  const signedAll = params.pledge === 'done' || grt !== 'none';
  const members: ViewMember[] = [...g.members.map(m => ({ ...m, key: m.name })), ...added].map(m => ({
    ...m,
    signed: signedAll || !!SIGNED_BY_GROUP[key][m.name],
  }));

  const model: GroupModel = {
    param: key,
    name: g.name,
    context: g.center,
    members,
    cgtDone: Math.max(g.cgtDone, params.cgtDone ?? 0),
    grt,
    grtSlot: g.grtSlot,
    approved: grt === 'passed' ? { name: BRANCH_MANAGER.name, at: '03 Nov' } : undefined,
    center: grt === 'passed' ? g.center : undefined,
    staleReport: g.staleReport,
    checks: ALWAYS_OK.map(label => ({ label, ok: true })),
    pledgeParam: params.pledge,
    exclude: [],
    addMembers: (picked: Candidate[]) =>
      setAdded(cur => [...cur, ...picked.map(c => ({ key: c.appId, name: c.name, role: 'Member' as const, amount: c.amount ?? 0, distanceM: c.distanceM }))]),
    // The demo groups are fixed: assigning a created group is the real flow.
    assign: (_code, name) => toast.show(`${g.name} assigned to ${name} (demo)`),
  };
  return <GroupView model={model} />;
};

const GroupRoute: React.FC = () => {
  const id = useRoute<any>().params?.group;
  return getCreatedGroup(id) ? <CreatedGroupView id={id} /> : <DemoGroup />;
};

export default GroupRoute;
