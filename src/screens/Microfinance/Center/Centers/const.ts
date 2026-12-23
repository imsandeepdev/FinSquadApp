import { Center, CenterStatus } from '../../../../reduxSaga/TypeRequest/center/centerTypes';

export type CenterFilter = 'all' | 'today' | CenterStatus;

export const FILTERS: { label: string; value: CenterFilter; match: (c: Center) => boolean }[] = [
  { label: 'All', value: 'all', match: () => true },
  { label: 'Meeting today', value: 'today', match: c => !!c.nextMeeting?.isToday },
  { label: 'Active', value: 'Active', match: c => c.status === 'Active' },
  { label: 'Forming', value: 'Forming', match: c => c.status === 'Forming' },
  { label: 'Inactive', value: 'Inactive', match: c => c.status === 'Inactive' },
];
