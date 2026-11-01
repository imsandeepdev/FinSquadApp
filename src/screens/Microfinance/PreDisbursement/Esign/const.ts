import { PEOPLE } from '../../mock';

export const BORROWER = PEOPLE.rekha;

export const AGREEMENT = {
  title: 'Loan agreement + KFS v1',
  meta: '12 pages · English · generated 05 Nov 2026',
};

export const SIGNERS = [
  { name: BORROWER.name, role: 'Borrower · Aadhaar eSign', aadhaarLast4: '6609', signed: false },
  { name: 'Rajesh Bind', role: 'Co-applicant', signedAt: '06 Nov, 10:31', signed: true },
];

export const LINK_SENT = { sentAt: '06 Nov 2026, 10:20', validFor: '24 hours' };

/** Plain-language form of SIGNER_MISMATCH / HASH_MISMATCH: raw codes never reach the phone UI. */
export const FAILURE_HINT = 'It fails if another person signs or the document changes.';
