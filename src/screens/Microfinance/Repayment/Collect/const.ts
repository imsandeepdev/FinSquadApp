import type { StatusChipProps } from '../../../../components/StatusChip';

export const COLLECTED_TODAY = { amount: 36450, target: 48600, centers: 3 };

export const CASH_IN_HAND = { amount: 11240, limit: 50000, note: 'Bhatpur C01 · deposit by 18:00' };

export interface MeetingRow {
  time: string;
  center: string;
  detail: string;
  chip: Pick<StatusChipProps, 'label' | 'tone' | 'icon'>;
  /** Only the meeting still to run opens the center meeting. */
  open?: boolean;
}

export const MEETINGS: MeetingRow[] = [
  { time: '07:30', center: 'Sarai Center 03', detail: '15 members · ₹15,180', chip: { label: 'Deposited', tone: 'success', icon: 'check' } },
  { time: '08:30', center: 'Bhatpur Center 01', detail: '15 members · ₹15,180', chip: { label: 'Closed', tone: 'success', icon: 'check' } },
  { time: '10:00', center: 'Rampur Center 04', detail: '₹6,090 in · ₹18,240 due', chip: { label: 'Scheduled', tone: 'info', icon: 'clock' }, open: true },
];

export const OVERDUE_LINK = '4 members · 2 promises due this week';
export const NEXT_7_DAYS = 'Next 7 days: Kothi Center 02 Wed · Sarai Center 03 Tue';
