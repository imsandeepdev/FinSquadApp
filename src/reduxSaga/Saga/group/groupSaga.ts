import { PayloadAction } from '@reduxjs/toolkit';
import { call, put, select, takeEvery, takeLatest, takeLeading } from 'redux-saga/effects';
import { isSessionError } from '../../Helper/common/apiHelper';
import { groupApi } from '../../Request/group/groupApi';
import { groupActions, GroupApiKey, groupRequests } from '../../Slice/group/groupSlice';
import type { RootState } from '../../Store';
import { ApiError, ApiRequestAction } from '../../TypeRequest/common/apiTypes';
import { ListResponse } from '../../TypeRequest/center/centerTypes';
import {
  CandidateList,
  CgtBody,
  CgtResponse,
  Group,
  GroupListItem,
  GrtRequestBody,
  PledgeBody,
  RemoveMemberArgs,
  UpdateGroupBody,
} from '../../TypeRequest/group/groupTypes';
import { spotIfKnown } from '../../../utils/location';
import { clientError, runApi } from '../common/apiSaga';

/** The open group's id (from 28 or 29); 30 to 35 need it. */
function* groupId() {
  const id: number | null = yield select((s: RootState) => s.group.groupId);
  if (id === null) throw clientError('NO_GROUP', 'Open the group again and retry.');
  return id;
}

/** Calls on the open group that answer the group (30 to 33, 35). */
const groupSave = <P>(key: GroupApiKey, api: (groupId: number, payload: P) => Promise<Group>, check?: (payload: P) => void) =>
  function* (action: ApiRequestAction<P, Group>) {
    yield* runApi(groupActions, key, action.meta, function* () {
      const id: number = yield* groupId();
      check?.(action.payload);
      const res: Group = yield call(api, id, action.payload);
      yield put(groupActions.groupLoaded(res));
      return res;
    });
  };

function* fetchCenterGroups(action: ApiRequestAction<number, GroupListItem[]>) {
  yield* runApi(groupActions, 'fetchCenterGroups', action.meta, function* () {
    const res: ListResponse<GroupListItem> = yield call(groupApi.getCenterGroups, action.payload);
    const items = res?.items ?? [];
    yield put(groupActions.centerGroupsLoaded({ centerId: action.payload, items }));
    return items;
  });
}

function* createGroup(action: ApiRequestAction<{ centerId: number; name: string }, Group>) {
  yield* runApi(groupActions, 'createGroup', action.meta, function* () {
    const { centerId, name } = action.payload;
    if (!name.trim()) throw clientError('VALIDATION', 'Enter the group name.');
    const res: Group = yield call(groupApi.createGroup, centerId, { name: name.trim() });
    yield put(groupActions.groupAdded({ centerId, group: res }));
    yield put(groupActions.groupLoaded(res));
    return res;
  });
}

function* fetchGroup(action: ApiRequestAction<number, Group>) {
  yield* runApi(groupActions, 'fetchGroup', action.meta, function* () {
    const res: Group = yield call(groupApi.getGroup, action.payload);
    yield put(groupActions.groupLoaded(res));
    return res;
  });
}

function* recordCgt(action: ApiRequestAction<CgtBody, CgtResponse>) {
  yield* runApi(groupActions, 'recordCgt', action.meta, function* () {
    const id: number = yield* groupId();
    const res: CgtResponse = yield call(groupApi.recordCgt, id, action.payload);
    yield put(groupActions.groupLoaded(res));
    yield put(groupActions.cgtRecorded(res.session ?? null));
    return res;
  });
}

function* fetchCandidates(action: ApiRequestAction<number, CandidateList>) {
  yield* runApi(groupActions, 'fetchCandidates', action.meta, function* () {
    const res: CandidateList = yield call(groupApi.getCandidates, action.payload);
    yield put(groupActions.candidatesLoaded({ ...res, groupId: action.payload }));
    return res;
  });
}

const updateGroup = groupSave<UpdateGroupBody>('updateGroup', groupApi.updateGroup);
const addMembers = groupSave<number[]>(
  'addMembers',
  (id, customerIds) => groupApi.addMembers(id, { customerIds }),
  ids => {
    if (!ids.length) throw clientError('VALIDATION', 'Choose at least one member.');
  },
);
const removeMember = groupSave<RemoveMemberArgs>(
  'removeMember',
  (id, { customerId, reason }) => groupApi.removeMember(id, customerId, reason.trim()),
  ({ reason }) => {
    const n = reason.trim().length;
    if (n < 5 || n > 200) throw clientError('VALIDATION', 'Write the reason in 5 to 200 letters.');
  },
);
const signPledge = groupSave<PledgeBody>('signPledge', async (id, body) => groupApi.signPledge(id, { ...(await spotIfKnown()), ...body }), ({ image, mode, witness }) => {
  if (!image) throw clientError('VALIDATION', 'The signature pad is empty.');
  if (mode === 'THUMB' && !witness) throw clientError('VALIDATION', 'Choose the witness for a thumb impression.');
});
const requestGrt = groupSave<GrtRequestBody>('requestGrt', groupApi.requestGrt);

/** The group is at another stage now (30 to 35): read it again (29). A failed 31 may have added them: read group and list again. */
function* refreshStaleGroup({ payload }: PayloadAction<{ key: GroupApiKey; error: ApiError }>) {
  if (payload.key === 'addMembers' && !isSessionError(payload.error)) {
    const open: number | null = yield select((s: RootState) => s.group.groupId);
    if (open !== null) {
      yield put(groupRequests.fetchGroup(open));
      yield put(groupRequests.fetchCandidates(open));
    }
    return;
  }
  if (!['GROUP_LOCKED', 'GROUP_NOT_READY', 'CGT_COMPLETE', 'MEMBER_NOT_FOUND'].includes(payload.error.code)) return;
  const id: number | null = yield select((s: RootState) => s.group.groupId);
  if (id !== null) yield put(groupRequests.fetchGroup(id));
}

export default function* groupSaga() {
  yield takeLatest(groupRequests.fetchCenterGroups.type, fetchCenterGroups);
  yield takeLeading(groupRequests.createGroup.type, createGroup);
  yield takeLatest(groupRequests.fetchGroup.type, fetchGroup);
  yield takeLeading(groupRequests.updateGroup.type, updateGroup);
  yield takeLeading(groupRequests.addMembers.type, addMembers);
  yield takeLeading(groupRequests.removeMember.type, removeMember);
  // Each member signs in turn: none may be dropped.
  yield takeEvery(groupRequests.signPledge.type, signPledge);
  yield takeLeading(groupRequests.recordCgt.type, recordCgt);
  yield takeLeading(groupRequests.requestGrt.type, requestGrt);
  yield takeLatest(groupRequests.fetchCandidates.type, fetchCandidates);
  yield takeEvery(groupActions.apiFail.type, refreshStaleGroup);
}
