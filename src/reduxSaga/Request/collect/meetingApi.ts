/** Collection · center meetings (69 to 72). */
import { ENDPOINTS } from '../../Config';
import { AttendanceBody, CloseMeetingBody, Meeting, MeetingHistory, Meetings } from '../../TypeRequest/collect';
import { apiRequest } from '../common/apiRequest';

export const meetingApi = {
  /** 69. */
  getMeetings: () => apiRequest<Meetings>({ url: ENDPOINTS.MEETINGS }),
  /** 70. */
  getMeeting: (centerId: number) => apiRequest<Meeting>({ url: ENDPOINTS.MEETING(centerId) }),
  /** 88. */
  getMeetingHistory: (centerId: number) => apiRequest<MeetingHistory>({ url: ENDPOINTS.MEETING_HISTORY(centerId) }),
  /** 71. Safe to send again. */
  markAttendance: (centerId: number, body: AttendanceBody) => apiRequest<Meeting>({ url: ENDPOINTS.MEETING_ATTENDANCE(centerId), method: 'POST', body }),
  /** 72. The same count sent again answers `repeated: true`. */
  closeMeeting: (centerId: number, body: CloseMeetingBody) => apiRequest<Meeting>({ url: ENDPOINTS.MEETING_CLOSE(centerId), method: 'POST', body }),
};
