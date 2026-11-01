import React from 'react';
import { useToast } from '../../../../../utils/provider/toastProvider';
import { CENTERS } from '../../../mock';
import { Candidate } from '../../AddMembers/types';
import { formationChecks, readyCustomers } from '../../CreateGroup/const';
import { addMembersTo, assignCenter, getCreatedGroup, removeMember, useCreatedGroups } from '../../groupStore';
import { grtSlotOf } from '../../GrtRequests/const';
import GroupView from '../GroupView';
import { GroupModel } from '../GroupView/types';

/**
 * A group made with "Create group" (route param `group` = its store id): same screen as the demo groups, fed from `groupStore`.
 * It joins no center until the Branch Manager approves it and the officer assigns one (step 8).
 */
const CreatedGroupView: React.FC<{ id: string }> = ({ id }) => {
  const toast = useToast();
  const created = useCreatedGroups();
  const g = getCreatedGroup(id)!;
  const people = readyCustomers(created);

  const model: GroupModel = {
    param: id,
    name: g.name,
    context: g.centerCode ? CENTERS.find(c => c.code === g.centerCode)?.name ?? g.centerCode : 'Not in a center yet',
    members: g.members.map(m => ({
      key: m.appId,
      name: m.name,
      role: m.role,
      amount: m.amount,
      signed: !!m.signed,
      distanceM: people.find(c => c.appId === m.appId)?.distanceM,
    })),
    cgtDone: g.cgtDone,
    grt: g.grt,
    grtSlot: grtSlotOf(g),
    approved: g.approvedBy,
    center: g.centerCode ? CENTERS.find(c => c.code === g.centerCode)?.name : undefined,
    checks: formationChecks(g.members.flatMap(m => people.filter(c => c.appId === m.appId))).slice(1),
    exclude: people.filter(c => c.inGroup).map(c => c.appId),
    addMembers: (picked: Candidate[]) =>
      addMembersTo(id, picked.map(c => ({ name: c.name, appId: c.appId, amount: c.amount ?? 0, role: 'Member' as const }))),
    removeMember: appId => removeMember(id, appId),
    assign: (code, name) => {
      assignCenter(id, code);
      toast.show(`${g.name} is now active in ${name}`);
    },
  };
  return <GroupView model={model} />;
};

export default CreatedGroupView;
