import { LoanFrequency } from '../../../../reduxSaga/TypeRequest/loanTypes';

export interface CenterFormValues {
  name: string;
  villageId: string;
  meetingPlace: string;
  landmark: string;
  frequency: LoanFrequency;
  /** MONTHLY: 1-4. */
  week: string;
  /** FORTNIGHTLY: the first meeting, DD/MM/YYYY, on the meeting day. */
  anchorDate: string;
  /** 1 = Monday ... 6 = Saturday. */
  day: string;
  /** "10:00", 24-hour. */
  time: string;
  targetGroups: number;
}

export const INITIAL_FORM: CenterFormValues = {
  name: '',
  villageId: '',
  meetingPlace: '',
  landmark: '',
  frequency: 'WEEKLY',
  week: '1',
  anchorDate: '',
  day: '3',
  time: '10:00',
  targetGroups: 4,
};

export const FREQUENCIES: { label: string; value: LoanFrequency }[] = [
  { label: 'Weekly', value: 'WEEKLY' },
  { label: 'Fortnightly', value: 'FORTNIGHTLY' },
  { label: 'Monthly', value: 'MONTHLY' },
];
export const WEEKS = ['1st', '2nd', '3rd', '4th'].map((label, i) => ({ label, value: String(i + 1) }));
export const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'].map((label, i) => ({ label, value: String(i + 1) })); // no Sunday

/** 08:00 to 18:00 in half hours (API 23): value "10:00", label "10:00 AM". */
export const TIMES = Array.from({ length: 21 }, (_, i) => {
  const minutes = 8 * 60 + i * 30;
  const hour = Math.floor(minutes / 60);
  const mm = String(minutes % 60).padStart(2, '0');
  return { value: `${String(hour).padStart(2, '0')}:${mm}`, label: `${String((hour % 12) || 12).padStart(2, '0')}:${mm} ${hour < 12 ? 'AM' : 'PM'}` };
});

/** Server field (VALIDATION `fields`) -> the form step that shows it. */
export const MEETING_FIELDS = ['meetingFrequency', 'meetingDay', 'meetingTime', 'weekOfMonth', 'meetingAnchorDate', 'targetGroups'];
