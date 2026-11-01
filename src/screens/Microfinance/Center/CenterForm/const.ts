import { PEOPLE } from '../../mock';
import { RAMPUR } from '../const';

export const INITIAL_FORM = {
  name: RAMPUR.name,
  village: RAMPUR.village,
  panchayat: 'Kothi',
  block: 'Mohanlalganj',
  areaType: 'Rural',
  place: RAMPUR.place,
  landmark: RAMPUR.landmark,
  frequency: 'Monthly',
  week: '2nd',
  day: 'Tuesday',
  time: '10:00 AM',
  leader: 'sunita',
  officer: RAMPUR.officer,
  targetGroups: 4,
};
export type CenterFormValues = typeof INITIAL_FORM;

/** Allocated by the server on save (shown as "Pending" while offline). */
export const CENTER_CODE = RAMPUR.code;

export const AREA_TYPES = ['Rural', 'Semi-urban', 'Urban'];
export const FREQUENCIES = ['Weekly', 'Fortnightly', 'Monthly'];
export const WEEKS = ['1st', '2nd', '3rd', '4th'];
export const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']; // no Sunday
/** 08:00 AM to 06:00 PM in half hours. */
export const TIMES = Array.from({ length: 21 }, (_, i) => {
  const minutes = 8 * 60 + i * 30;
  const hour = Math.floor(minutes / 60);
  return `${String((hour % 12) || 12).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')} ${hour < 12 ? 'AM' : 'PM'}`;
});

/** Members of the groups in this center can lead it. */
export const LEADERS = (['sunita', 'kamla', 'rekha', 'pushpa', 'geeta'] as const).map(key => ({ label: PEOPLE[key].name, value: key }));
/** Only officers on the same product (MF01) are offered. */
export const OFFICERS = [RAMPUR.officer];
