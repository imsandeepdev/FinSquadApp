import { formatMoney } from '../../../../common/utils/format';
import { CollectionItem, CollectView } from '../../../../reduxSaga/TypeRequest/collect';

export const VIEWS: { label: string; value: CollectView }[] = [
  { label: 'Today', value: 'today' },
  { label: 'Overdue', value: 'overdue' },
  { label: 'Upcoming', value: 'upcoming' },
  { label: 'All', value: 'all' },
];

export const EMPTY: Record<CollectView, { title: string; description: string }> = {
  today: { title: 'Nothing to collect today', description: 'See Upcoming for the next installments.' },
  overdue: { title: 'Nobody is overdue', description: 'Every installment so far is paid.' },
  upcoming: { title: 'Nothing upcoming', description: 'Loans come here after their payout.' },
  all: { title: 'No running loans', description: 'Loans come here after their payout.' },
};

export interface CenterSection {
  title: string;
  /** "10:00", when the center meets. */
  time: string;
  /** A group of a center with more than one: "₹975 in, ₹866 left", in place of the time. */
  money?: string;
  data: CollectionItem[];
}

/**
 * The list as it came, with the loans of one center together (in the order the centers first appear). A center with more than one
 * group has a part for each group, with what came today (left out when nothing came) and what is left: today's and the overdue.
 */
export const byCenter = (items: CollectionItem[]): CenterSection[] => {
  const centers = new Map<string, Map<string, CollectionItem[]>>();
  items.forEach(i => {
    const groups = centers.get(i.center ?? 'No center') ?? new Map<string, CollectionItem[]>();
    groups.set(i.group ?? '', [...(groups.get(i.group ?? '') ?? []), i]);
    centers.set(i.center ?? 'No center', groups);
  });
  return [...centers].flatMap(([center, groups]) =>
    [...groups].map(([group, data]): CenterSection => {
      const time = data[0].meetingTime?.slice(0, 5) ?? '';
      if (groups.size < 2) return { title: center, time, data };
      const sum = (f: (i: CollectionItem) => number) => data.reduce((n, i) => n + f(i), 0);
      return { title: `${center} · ${group || 'No group'}`, time, money: [sum(i => i.paidToday) > 0 ? `${formatMoney(sum(i => i.paidToday))} in` : null, `${formatMoney(sum(i => i.overdue + i.dueToday))} left`].filter(Boolean).join(', '), data };
    }),
  );
};
