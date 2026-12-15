import { IconName } from '../../../../components';
import { DocumentType } from '../../../../reduxSaga/TypeRequest/onboardingTypes';

export const VOTER_RE = /^[A-Z]{3}[0-9]{7}$/;

/** Types the agent can upload / replace / remove (API 15). Others in the file (Aadhaar) are view-only. */
export const UPLOADABLE: DocumentType[] = ['voterFront', 'voterBack', 'passbook'];

/** Icon per document type from the customer file. */
export const DOC_ICON: Record<string, IconName> = {
  voterFront: 'idcard',
  voterBack: 'idcard',
  aadhaar: 'fingerprint',
  passbook: 'bank',
};

/** What to upload, shown while a document is missing. */
export const DOC_META: Record<string, string> = {
  voterFront: 'Photo of the side with the photo and EPIC number',
  voterBack: 'Photo of the side with the address',
  aadhaar: 'KYC was done by Aadhaar OTP',
  passbook: 'Optional · speeds up penny drop',
};

/** Voter ID shown as "XXX7731". */
export const maskVoter = (v: string) => (VOTER_RE.test(v) ? `XXX${v.slice(-4)}` : v);
