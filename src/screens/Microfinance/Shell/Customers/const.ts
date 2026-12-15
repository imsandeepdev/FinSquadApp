import { AppFilter } from './types';

export const SEGMENTS = [
  { label: 'Onboarding', value: 'onboarding' },
  { label: 'Applications', value: 'applications' },
];

/** Applications tab chips: the `status` query of GET /mobile/customers; counts come from the response. */
export const FILTERS: { label: string; value: AppFilter }[] = [
  { label: 'All', value: 'all' },
  { label: 'Draft', value: 'draft' },
  { label: 'Submitted', value: 'submitted' },
  { label: 'Sent back', value: 'sentBack' },
  { label: 'Sanctioned', value: 'sanctioned' },
];
