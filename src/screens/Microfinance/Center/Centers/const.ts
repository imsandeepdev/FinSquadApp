import { Center, CenterStatus } from '../../../../reduxSaga/TypeRequest/centerTypes';

export type CenterFilter = 'all' | CenterStatus;

export const FILTERS: { label: string; value: CenterFilter; match: (c: Center) => boolean }[] = [
  { label: 'All', value: 'all', match: () => true },
  { label: 'Active', value: 'Active', match: c => c.status === 'Active' },
  { label: 'Forming', value: 'Forming', match: c => c.status === 'Forming' },
  { label: 'Inactive', value: 'Inactive', match: c => c.status === 'Inactive' },
];
