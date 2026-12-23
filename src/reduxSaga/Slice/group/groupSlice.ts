import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import { StatusMap } from '../../TypeRequest/common/apiTypes';
import {
  CandidateList,
  CgtBody,
  CgtResponse,
  CgtSessionResult,
  Group,
  GroupListItem,
  GrtRequestBody,
  PledgeBody,
  RemoveMemberArgs,
  UpdateGroupBody,
} from '../../TypeRequest/group/groupTypes';
import { apiAction, statusReducers } from '../common/apiStatus';
import { sessionCleared } from '../auth/authSlice';

/**
 * Stage 5 · group formation: 27 to 35. Calls after 28 / 29 work on the open group (state.groupId),
 * so screens never pass :groupId. Open a group with createGroup (28) or fetchGroup (29).
 */
export const groupRequests = {
  /** 27. The groups of a center. */
  fetchCenterGroups: apiAction<number, GroupListItem[]>('group/fetchCenterGroups'),
  /** 28. New group in a center; it becomes the open group. */
  createGroup: apiAction<{ centerId: number; name: string }, Group>('group/createGroup'),
  /** 29. Group screen: open / refresh. */
  fetchGroup: apiAction<number, Group>('group/fetchGroup'),
  /** 30. Leader, secretary, no-relatives tick, name. */
  updateGroup: apiAction<UpdateGroupBody, Group>('group/updateGroup'),
  /** 31. Add members (customer ids). */
  addMembers: apiAction<number[], Group>('group/addMembers'),
  /** 32. Remove a member with the reason. */
  removeMember: apiAction<RemoveMemberArgs, Group>('group/removeMember'),
  /** 33. One member's pledge signature. */
  signPledge: apiAction<PledgeBody, Group>('group/signPledge'),
  /** 34. One CGT session. */
  recordCgt: apiAction<CgtBody, CgtResponse>('group/recordCgt'),
  /** 35. Request GRT. */
  requestGrt: apiAction<GrtRequestBody, Group>('group/requestGrt'),
  /** Customers who can join a group (application saved, no group yet), from the customer list. */
  fetchCandidates: apiAction<number, CandidateList>('group/fetchCandidates'),
};

export type GroupApiKey = keyof typeof groupRequests;

export interface GroupState {
  /** 27, per center id. */
  byCenter: Record<number, GroupListItem[]>;
  groupId: number | null;
  group: Group | null;
  /** 34: the session just recorded (restarted, Incomplete message). */
  lastCgt: CgtSessionResult | null;
  /** Who can be added with 31. */
  candidates: (CandidateList & { groupId: number }) | null;
  status: StatusMap<GroupApiKey>;
}

const initialState: GroupState = { byCenter: {}, groupId: null, group: null, lastCgt: null, candidates: null, status: {} };

const listItem = ({ id, code, name, status, statusText, size }: Group): GroupListItem => ({ id, code, name, status, statusText, memberCount: size.members });

const groupSlice = createSlice({
  name: 'group',
  initialState,
  reducers: {
    ...statusReducers<GroupApiKey>(),
    centerGroupsLoaded(state, { payload }: PayloadAction<{ centerId: number; items: GroupListItem[] }>) {
      state.byCenter[payload.centerId] = payload.items;
    },
    groupLoaded(state, { payload }: PayloadAction<Group>) {
      if (state.groupId !== payload.id) state.lastCgt = null;
      state.groupId = payload.id;
      state.group = payload;
      // Keep the center's list in step.
      Object.values(state.byCenter).forEach(list => {
        const i = list.findIndex(g => g.id === payload.id);
        if (i >= 0) list[i] = listItem(payload);
      });
    },
    groupAdded(state, { payload }: PayloadAction<{ centerId: number; group: Group }>) {
      (state.byCenter[payload.centerId] ??= []).push(listItem(payload.group));
    },
    cgtRecorded(state, { payload }: PayloadAction<CgtSessionResult | null>) {
      state.lastCgt = payload;
    },
    candidatesLoaded(state, { payload }: PayloadAction<CandidateList & { groupId: number }>) {
      state.candidates = payload;
    },
  },
  extraReducers: builder => {
    builder.addCase(sessionCleared, () => initialState);
  },
});

export const groupActions = groupSlice.actions;
export default groupSlice.reducer;
