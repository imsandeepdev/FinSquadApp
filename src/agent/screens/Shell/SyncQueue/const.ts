import { SyncItem } from './types';

/** 14 records: 1 failed + 1 conflict + 12 pending (10 receipts + onboarding + CGT photos). */
export const SYNC_ITEMS: SyncItem[] = [
  {
    id: 'anita',
    status: 'failed',
    icon: 'userPlus',
    title: 'Customer · Anita Kushwaha',
    subtitle: 'Yesterday 16:40',
    note: 'Another agent already onboards this customer.',
    records: 1,
  },
  {
    id: 'kamla',
    status: 'conflict',
    icon: 'trending',
    title: 'Income assessment · Kamla Yadav',
    subtitle: 'Yesterday 15:12 · changed on the server too',
    records: 1,
  },
  {
    id: 'bhatpur',
    status: 'pending',
    icon: 'wallet',
    title: 'Collections · Bhatpur Center 01',
    subtitle: '10 receipts · OFF-7F2A-0031 to 0040',
    records: 10,
  },
  {
    id: 'savitri',
    status: 'pending',
    icon: 'userPlus',
    title: 'Customer onboarding · Savitri Verma',
    subtitle: 'Yesterday 17:05 · 6 photos',
    records: 1,
  },
  {
    id: 'cgt',
    status: 'pending',
    icon: 'users',
    title: 'CGT session · Durga JLG-3',
    subtitle: 'Today 09:50 · 4 photos',
    records: 1,
  },
];
