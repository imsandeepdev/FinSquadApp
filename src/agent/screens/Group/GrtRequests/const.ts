import { parseDate } from '../../../../common/components/AppDatePicker';
import type { CreatedGroup } from '../groupStore';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** "Tue 03 Nov · 11:00 AM" */
export const slotLabel = (d: Date, time: string) =>
  `${WEEKDAYS[d.getDay()]} ${String(d.getDate()).padStart(2, '0')} ${MONTHS[d.getMonth()]} · ${time}`;

/** "Tue 03 Nov · 11:00 AM" of a group made on the phone, from the day and time it asked for. */
export const grtSlotOf = (g: Pick<CreatedGroup, 'grtDate' | 'grtTime'>) =>
  g.grtDate ? slotLabel(parseDate(g.grtDate) ?? new Date(), g.grtTime ?? '') : '';

/** Requested = the Branch Manager still has to confirm the slot; scheduled = confirmed; passed = tested, to be approved. */
export type RequestStatus = 'requested' | 'scheduled' | 'passed' | 'approved' | 'failed';

export interface GrtRequestItem {
  id: string;
  group: string;
  centre: string;
  /** DD/MM/YYYY, as the date picker stores it. */
  date: string;
  time: string;
  detail: string;
  /** What the officer attached: "5 of 5 members verified, documents attached". */
  summary: string;
  status: RequestStatus;
  /** Set for groups made on the phone: the id in `groupStore`. */
  created?: boolean;
}

export const summaryLine = (verified: number, size: number) =>
  `Verification summary: ${verified} of ${size} members verified, ${verified === size ? 'documents attached' : 'documents missing'}`;

export const REQUESTS: GrtRequestItem[] = [
  { id: 'laxmi', group: 'Laxmi JLG-2', centre: 'Rampur Center 04', date: '03/11/2026', time: '11:00 AM', detail: '5 members · CGT 27–29 Oct', summary: summaryLine(5, 5), status: 'requested' },
  { id: 'sita', group: 'Sita JLG-1', centre: 'Sarai Center 03', date: '04/11/2026', time: '12:00 PM', detail: '5 members · CGT 28–30 Oct', summary: summaryLine(5, 5), status: 'requested' },
];

export const FAILED = {
  group: 'Kaveri JLG-2',
  centre: 'Kothi Center 02',
  slot: 'Re-GRT from Fri 06 Nov',
  detail: 'Failed Fri 30 Oct · 1 attempt left',
};
