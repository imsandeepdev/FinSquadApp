import { CUSTOMER } from '../const';

/** A checksum-valid demo number ending 4821; it is never stored, only the last 4 digits are. */
export const DEMO_AADHAAR = '234764294821';

export const AADHAAR_CONSENT = { version: 'aadhaar-ekyc-v1' };

/** What UIDAI returns for the demo customer. */
export const AADHAAR_RESULT = {
  name: CUSTOMER.name,
  line: `${CUSTOMER.dobLabel} · ${CUSTOMER.gender}`,
  address: `Ward 6, House 112, ${CUSTOMER.village}, Kothi, Lucknow ${CUSTOMER.pin}`,
};

// Verhoeff checksum tables (the last Aadhaar digit is a check digit).
const D = [
  [0, 1, 2, 3, 4, 5, 6, 7, 8, 9], [1, 2, 3, 4, 0, 6, 7, 8, 9, 5], [2, 3, 4, 0, 1, 7, 8, 9, 5, 6],
  [3, 4, 0, 1, 2, 8, 9, 5, 6, 7], [4, 0, 1, 2, 3, 9, 5, 6, 7, 8], [5, 9, 8, 7, 6, 0, 4, 3, 2, 1],
  [6, 5, 9, 8, 7, 1, 0, 4, 3, 2], [7, 6, 5, 9, 8, 2, 1, 0, 4, 3], [8, 7, 6, 5, 9, 3, 2, 1, 0, 4],
  [9, 8, 7, 6, 5, 4, 3, 2, 1, 0],
];
const P = [
  [0, 1, 2, 3, 4, 5, 6, 7, 8, 9], [1, 5, 7, 6, 2, 8, 3, 0, 9, 4], [5, 8, 0, 3, 7, 9, 6, 1, 4, 2],
  [8, 9, 1, 6, 0, 4, 3, 5, 2, 7], [9, 4, 5, 3, 1, 2, 6, 8, 7, 0], [4, 2, 8, 6, 5, 7, 3, 9, 0, 1],
  [2, 7, 9, 3, 8, 0, 6, 4, 1, 5], [7, 0, 4, 6, 9, 1, 3, 2, 5, 8],
];

export const isValidAadhaar = (n: string) =>
  /^[2-9]\d{11}$/.test(n) && [...n].reverse().reduce((c, d, i) => D[c][P[i % 8][Number(d)]], 0) === 0;

/** "234764294821" -> "2347 6429 4821" */
export const groupAadhaar = (n: string) => n.replace(/(\d{4})(?=\d)/g, '$1 ');
