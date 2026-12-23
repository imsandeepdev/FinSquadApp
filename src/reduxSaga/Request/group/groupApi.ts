/** Group formation: 27 to 35. Every call answers the group. */
import { ENDPOINTS } from '../../Config';
import { ListResponse } from '../../TypeRequest/center/centerTypes';
import {
  AddMembersBody,
  CandidateList,
  CgtBody,
  CgtResponse,
  CreateGroupBody,
  Group,
  GroupListItem,
  GrtRequestBody,
  PledgeBody,
  UpdateGroupBody,
} from '../../TypeRequest/group/groupTypes';
import { apiRequest } from '../common/apiRequest';

export const groupApi = {
  /** 27. */
  getCenterGroups: (centerId: number) => apiRequest<ListResponse<GroupListItem>>({ url: ENDPOINTS.CENTER_GROUPS(centerId) }),

  /** 28. Then add members with 31. */
  createGroup: (centerId: number, body: CreateGroupBody) =>
    apiRequest<Group>({ url: ENDPOINTS.CENTER_GROUPS(centerId), method: 'POST', body }),

  /** 29. Members, the seven checks, pledge, CGT, GRT and what is next. */
  getGroup: (groupId: number) => apiRequest<Group>({ url: ENDPOINTS.GROUP(groupId) }),

  /** 30. Name, leader, secretary, no-relatives tick. */
  updateGroup: (groupId: number, body: UpdateGroupBody) =>
    apiRequest<Group>({ url: ENDPOINTS.GROUP(groupId), method: 'PATCH', body }),

  /** Who can join, and why the others cannot. */
  getCandidates: (groupId: number) => apiRequest<CandidateList>({ url: ENDPOINTS.GROUP_CANDIDATES(groupId) }),

  /** 31. */
  addMembers: (groupId: number, body: AddMembersBody) =>
    apiRequest<Group>({ url: ENDPOINTS.GROUP_MEMBERS(groupId), method: 'POST', body }),

  /** 32. */
  removeMember: (groupId: number, customerId: number, reason: string) =>
    apiRequest<Group>({ url: ENDPOINTS.GROUP_MEMBER_REMOVE(groupId, customerId), method: 'POST', body: { reason } }),

  /** 33. */
  signPledge: (groupId: number, body: PledgeBody) =>
    apiRequest<Group>({ url: ENDPOINTS.GROUP_PLEDGE(groupId), method: 'POST', body }),

  /** 34. */
  recordCgt: (groupId: number, body: CgtBody) =>
    apiRequest<CgtResponse>({ url: ENDPOINTS.GROUP_CGT(groupId), method: 'POST', body }),

  /** 35. */
  requestGrt: (groupId: number, body: GrtRequestBody) =>
    apiRequest<Group>({ url: ENDPOINTS.GROUP_GRT_REQUEST(groupId), method: 'POST', body }),
};
