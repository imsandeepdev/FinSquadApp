import { CenterInfo, PEOPLE } from '../../mock';
import { EXTRA_PEOPLE } from '../../Shell/extraPeople';

/** Codes of the centers that meet on the demo day (none: the next meetings are later in the week). */
const MEETING_TODAY: string[] = [];

export type CenterFilter = 'all' | 'active' | 'forming' | 'today' | 'pending';

export const FILTERS: { label: string; value: CenterFilter; match: (c: CenterInfo) => boolean }[] = [
  { label: 'All', value: 'all', match: () => true },
  { label: 'Active', value: 'active', match: c => c.status === 'Active' },
  { label: 'Forming', value: 'forming', match: c => c.status === 'Forming' },
  { label: 'Meeting today', value: 'today', match: c => MEETING_TODAY.includes(c.code) },
  { label: 'Pending sync', value: 'pending', match: c => c.status === 'Pending sync' },
];

const NAMES: Record<string, string[]> = {
  'RMP-C04': [PEOPLE.sunita, PEOPLE.kamla, PEOPLE.rekha, PEOPLE.pushpa, PEOPLE.geeta].map(p => p.name),
  'BTP-C01': ['Rani Devi', 'Parvati Singh', 'Shanti Devi', 'Lakshmi Verma'],
  'KTH-C02': ['Chandni Gupta', 'Babita Rani', 'Poonam Yadav', 'Seema Kumari'],
  'SRI-C03': [PEOPLE.usha, EXTRA_PEOPLE.radha, EXTRA_PEOPLE.munni, EXTRA_PEOPLE.phool].map(p => p.name),
};

/** One entry per member so the AvatarStack's "+N" is right; only the first few have real names. */
export const memberNames = (c: CenterInfo): string[] =>
  Array.from({ length: c.members }, (_, i) => NAMES[c.code]?.[i] ?? `Member ${i + 1}`);
