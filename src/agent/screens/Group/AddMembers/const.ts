import { FULL, MAX_DISTANCE_M } from '../verification';
import { Candidate, Frequency } from './types';

/** The group meets monthly and every member must live within 1 km. */
export const GROUP_FREQUENCY: Frequency = 'Monthly';

export const CANDIDATES: Candidate[] = [
  { appId: 'APP-1072', name: 'Anita Kushwaha', amount: 30000, distanceM: 380, frequency: 'Monthly' },
  { appId: 'APP-1074', name: 'Lalti Devi', amount: 20000, distanceM: 520, frequency: 'Monthly' },
  { appId: 'APP-1075', name: 'Mamta Yadav', sameHouseholdAs: 'Kamla Yadav' },
  { appId: 'APP-1076', name: 'Shobha Rawat', amount: 25000, distanceM: 1400, frequency: 'Monthly' },
  { appId: 'APP-1077', name: 'Kiran Pal', amount: 15000, distanceM: 610, frequency: 'Weekly' },
  { appId: 'APP-1071', name: 'Savitri Verma', amount: 30000, distanceM: 450, frequency: 'Monthly' },
  { appId: 'APP-1078', name: 'Radha Maurya', amount: 20000, distanceM: 300, frequency: 'Monthly' },
  { appId: 'APP-1079', name: 'Sarita Devi', amount: 25000, distanceM: 700, frequency: 'Monthly' },
  { appId: 'APP-1080', name: 'Munni Bind', amount: 30000, distanceM: 820, frequency: 'Monthly', verification: { ...FULL, housePhoto: undefined } },
  { appId: 'APP-1081', name: 'Phulmati Rawat', amount: 15000, distanceM: 940, frequency: 'Monthly', verification: { ...FULL, creditCheck: false } },
  { appId: 'APP-1082', name: 'Babli Nishad', amount: 20000, distanceM: 260, frequency: 'Monthly', verification: { ...FULL, idProof: false } },
];

/** Pre-ticked in the mockup. */
export const DEFAULT_SELECTED = ['APP-1072', 'APP-1074'];

export const isTooFar = (c: Candidate) => (c.distanceM ?? 0) > MAX_DISTANCE_M;
export const isWrongFrequency = (c: Candidate) => !!c.frequency && c.frequency !== GROUP_FREQUENCY;
export const isBlocked = (c: Candidate) => !!c.sameHouseholdAs || !!c.inGroup || isTooFar(c) || isWrongFrequency(c);

export const distanceLabel = (m: number) => (m < 1000 ? `${m} m` : `${(m / 1000).toFixed(1)} km`);

/** Why a row is grey, in one plain sentence (undefined = can be picked). */
export const blockReason = (c: Candidate) =>
  c.inGroup
    ? `Already in ${c.inGroup} · a person joins one group only`
    : c.sameHouseholdAs
      ? `Same household as ${c.sameHouseholdAs} · one member per household`
      : isTooFar(c)
        ? `Lives ${distanceLabel(c.distanceM ?? 0)} away · members must be within 1 km`
        : isWrongFrequency(c)
          ? `Repays ${c.frequency} · this group repays ${GROUP_FREQUENCY}`
          : undefined;
