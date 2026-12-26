/** Collection · center meetings (69 to 72): today's list, one meeting, attendance and closing. Every answer is the whole meeting. */
import { call, put, select } from 'redux-saga/effects';
import { collectApi } from '../../Request/collect';
import { collectActions } from '../../Slice/collect/collectSlice';
import type { RootState } from '../../Store';
import { ApiRequestAction } from '../../TypeRequest/common/apiTypes';
import { AttendanceBody, CloseMeetingBody, Meeting, Meetings } from '../../TypeRequest/collect';
import { runApi } from '../common/apiSaga';

export const currentMeeting = (s: RootState) => s.collect.meeting;

export function* fetchMeetings(action: ApiRequestAction<void, Meetings>) {
  yield* runApi(collectActions, 'fetchMeetings', action.meta, function* () {
    const res: Meetings = yield call(collectApi.getMeetings);
    yield put(collectActions.meetingsLoaded(res));
    return res;
  });
}

export function* fetchMeeting(action: ApiRequestAction<number, Meeting>) {
  yield* runApi(collectActions, 'fetchMeeting', action.meta, function* () {
    yield put(collectActions.meetingOpened(action.payload));
    const before: Meeting | null = yield select(currentMeeting);
    const res: Meeting = yield call(collectApi.getMeeting, action.payload);
    // A mark or the closing saved while this was loading brought newer figures.
    const now: Meeting | null = yield select(currentMeeting);
    if (now !== before && now) return now;
    yield put(collectActions.meetingLoaded(res));
    return res;
  });
}

export function* markAttendance(action: ApiRequestAction<{ centerId: number; body: AttendanceBody }, Meeting>) {
  yield* runApi(collectActions, 'markAttendance', action.meta, function* () {
    const res: Meeting = yield call(collectApi.markAttendance, action.payload.centerId, action.payload.body);
    yield put(collectActions.meetingLoaded(res));
    return res;
  });
}

export function* closeMeeting(action: ApiRequestAction<{ centerId: number; body: CloseMeetingBody }, Meeting>) {
  yield* runApi(collectActions, 'closeMeeting', action.meta, function* () {
    const res: Meeting = yield call(collectApi.closeMeeting, action.payload.centerId, action.payload.body);
    yield put(collectActions.meetingLoaded(res));
    return res;
  });
}
