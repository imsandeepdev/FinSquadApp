import { IconName } from '../../../../components';

export const VOTER_RE = /^[A-Z]{3}[0-9]{7}$/;

export const DEFAULTS = { voter: 'ABC1237731', pan: '' };

export type DocId = 'voterFront' | 'voterBack' | 'aadhaar' | 'passbook';
export type DocStatus = 'uploaded' | 'notNeeded' | 'missing';

export interface DocDef {
  id: DocId;
  icon: IconName;
  name: string;
  /** What to upload; shown while the document is missing. */
  meta: string;
  required?: boolean;
  /** Shown for the documents that were already on file when the screen opens. */
  uploadedMeta?: string;
}

export const DOCS: DocDef[] = [
  { id: 'voterFront', icon: 'idcard', name: 'Voter ID · front', meta: 'Photo of the side with the photo and EPIC number', required: true, uploadedMeta: '1 page · 206 KB · today 10:36' },
  { id: 'voterBack', icon: 'idcard', name: 'Voter ID · back', meta: 'Photo of the side with the address', required: true, uploadedMeta: '1 page · 206 KB · today 10:36' },
  { id: 'aadhaar', icon: 'fingerprint', name: 'Aadhaar · front & back', meta: 'KYC was done by Aadhaar OTP' },
  { id: 'passbook', icon: 'bank', name: 'Bank passbook · first page', meta: 'Optional · speeds up penny drop' },
];

export const INITIAL_STATUS: Record<DocId, DocStatus> = {
  voterFront: 'uploaded',
  voterBack: 'uploaded',
  aadhaar: 'notNeeded',
  passbook: 'missing',
};

/** Voter ID shown as "XXX7731". */
export const maskVoter = (v: string) => (VOTER_RE.test(v) ? `XXX${v.slice(-4)}` : v);
