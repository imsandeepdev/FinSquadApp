import type { MeetingMemberStatus } from '../../../../reduxSaga/TypeRequest/collect';
import type { StatusChipProps } from '../../../../common/components/StatusChip';
import { MEMBERS } from '../const';
import { CollectMember } from '../types';

export const SUMMARY = { collected: 13680, due: 18240, paid: 14, members: 20, attendance: 18, partial: 2, overdue: 1586 };

export const STARTED = 'Started 10:02 · 40 m';

type Chip = Pick<StatusChipProps, 'label' | 'tone' | 'icon' | 'dashed'>;

export const STATUS_CHIP = {
  paid: { label: 'Paid', tone: 'success', icon: 'shieldCheck' },
  autopay: { label: 'Autopay ✓', tone: 'success', icon: 'shieldCheck' },
  partial: { label: 'Partial', tone: 'warning', icon: 'clock' },
  absent: { label: 'Absent', tone: 'neutral', icon: 'minus', dashed: true },
} satisfies Record<string, Chip>;

export interface MemberRow {
  member: CollectMember;
  /** Second line: "Laxmi JLG-2 · Cash", "₹1,000 so far", "absent". */
  note: string;
  status: keyof typeof STATUS_CHIP;
  present: boolean;
}

export interface MeetingGroup {
  name: string;
  collected: number;
  due: number;
  /** Groups with no rows listed show their header only (as the mockup does). */
  rows: MemberRow[];
}

export const GROUPS: MeetingGroup[] = [
  {
    name: 'Laxmi JLG-2',
    collected: 5494,
    due: 7137,
    rows: [
      { member: MEMBERS.sunita, note: 'Laxmi JLG-2 · Cash', status: 'paid', present: true },
      { member: MEMBERS.kamla, note: 'Laxmi JLG-2 · UPI', status: 'paid', present: true },
      { member: MEMBERS.rekha, note: 'Laxmi JLG-2 · Autopay', status: 'autopay', present: true },
      { member: MEMBERS.geeta, note: '₹1,000 so far', status: 'partial', present: true },
      { member: MEMBERS.pushpa, note: 'absent', status: 'absent', present: false },
    ],
  },
  { name: 'Laxmi JLG-1', collected: 4644, due: 6758, rows: [] },
  { name: 'Ganga JLG-4', collected: 2020, due: 2423, rows: [] },
  { name: 'Durga JLG-3', collected: 1522, due: 1922, rows: [] },
];

// ---------- Live meeting (70) ----------

export const MEMBER_CHIP: Record<MeetingMemberStatus, Chip> = {
  PAID: { label: 'Paid', tone: 'success', icon: 'shieldCheck' },
  AUTOPAY: { label: 'Autopay ✓', tone: 'success', icon: 'shieldCheck' },
  PARTIAL: { label: 'Partial', tone: 'warning', icon: 'clock' },
  ABSENT: { label: 'Absent', tone: 'neutral', icon: 'minus', dashed: true },
  DUE: { label: 'Due', tone: 'info', icon: 'wallet' },
  NOTHING_DUE: { label: 'Nothing due', tone: 'neutral', icon: 'check' },
  NO_LOAN: { label: 'No loan', tone: 'neutral', icon: 'minus', dashed: true },
};

const pad = (n: number) => String(n).padStart(2, '0');
/** "10:02", the phone's time of an ISO instant. */
export const clock = (iso: string) => {
  const d = new Date(iso);
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
};
