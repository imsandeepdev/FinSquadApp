/** Members live, and their house photo must be taken, within 1 km of the meeting point. */
export const MAX_DISTANCE_M = 1000;

/** The five checks a customer needs before a group may go to the Branch Manager. */
export type VerifyKey = 'aadhaar' | 'livePhoto' | 'housePhoto' | 'idProof' | 'creditCheck';

export interface Verification {
  aadhaar: boolean;
  /** Live photo matched the Aadhaar photo. */
  livePhoto: boolean;
  /** Metres between the geo-tag of the house photo and the group's meeting point; undefined = not taken yet. */
  housePhoto?: number;
  /** Voter ID (or another ID proof) uploaded. */
  idProof: boolean;
  creditCheck: boolean;
}

export const FULL: Verification = { aadhaar: true, livePhoto: true, housePhoto: 380, idProof: true, creditCheck: true };

export const VERIFY_ITEMS: { key: VerifyKey; label: string; missing: string; action: string }[] = [
  { key: 'aadhaar', label: 'Aadhaar KYC', missing: 'Aadhaar', action: 'Verify Aadhaar (OTP)' },
  { key: 'livePhoto', label: 'Live photo · face match', missing: 'live photo', action: 'Take live photo' },
  { key: 'housePhoto', label: 'House photo · geo-tagged within 1 km', missing: 'house photo', action: 'Take house photo' },
  { key: 'idProof', label: 'ID proof · Voter ID', missing: 'Voter ID', action: 'Upload Voter ID' },
  { key: 'creditCheck', label: 'Credit check', missing: 'credit check', action: 'Run credit check' },
];

export const isDone = (v: Verification, key: VerifyKey) =>
  key === 'housePhoto' ? v.housePhoto !== undefined && v.housePhoto <= MAX_DISTANCE_M : v[key];

export const missingItems = (v: Verification) => VERIFY_ITEMS.filter(i => !isDone(v, i.key));
export const isVerified = (v: Verification) => missingItems(v).length === 0;
export const doneCount = (v: Verification) => VERIFY_ITEMS.length - missingItems(v).length;

/** "Missing: house photo, Voter ID" */
export const missingLine = (v: Verification) => `Missing: ${missingItems(v).map(i => i.missing).join(', ')}`;
