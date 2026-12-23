import type { StatusChipProps } from '../../../../components/StatusChip';
import { CollectionItem, CollectView, TodayMeeting } from '../../../../reduxSaga/TypeRequest/collect';

/** 69 `status`: STARTED once someone is marked, CLOSED once the officer closed it (72). */
export const MEETING_CHIP: Record<TodayMeeting['status'], Pick<StatusChipProps, 'label' | 'tone' | 'icon'>> = {
  SCHEDULED: { label: 'Scheduled', tone: 'neutral', icon: 'clock' },
  STARTED: { label: 'Started', tone: 'info', icon: 'userCheck' },
  CLOSED: { label: 'Closed', tone: 'success', icon: 'lock' },
};

export const VIEWS: { label: string; value: CollectView }[] = [
  { label: 'Today', value: 'today' },
  { label: 'Overdue', value: 'overdue' },
  { label: 'Upcoming', value: 'upcoming' },
  { label: 'All', value: 'all' },
];

export const EMPTY: Record<CollectView, { title: string; description: string }> = {
  today: { title: 'Nothing to collect today', description: 'See Upcoming for the next instalments.' },
  overdue: { title: 'Nobody is overdue', description: 'Every instalment so far is paid.' },
  upcoming: { title: 'Nothing upcoming', description: 'Loans come here after their payout.' },
  all: { title: 'No running loans', description: 'Loans come here after their payout.' },
};

export interface CenterSection {
  title: string;
  /** "10:00", when the center meets. */
  time: string;
  data: CollectionItem[];
}

/** The list as it came, with the loans of one center together (in the order the centers first appear). */
export const byCenter = (items: CollectionItem[]): CenterSection[] => {
  const map = new Map<string, CenterSection>();
  items.forEach(i => {
    const title = i.center ?? 'No center';
    const section = map.get(title) ?? { title, time: i.meetingTime?.slice(0, 5) ?? '', data: [] };
    section.data.push(i);
    map.set(title, section);
  });
  return [...map.values()];
};
