import { IconName, TimelineItem } from '../../../../components';
import { CUSTOMER } from '../const';

export const JOURNEY = [
  { label: 'Customer', id: CUSTOMER.id, sub: 'KYC', current: true },
  { label: 'Application', id: 'Not yet', sub: 'stage 2' },
  { label: 'Group', id: 'Not yet', sub: 'GRT' },
  { label: 'Loan', id: 'Not yet', sub: 'disbursal' },
];

/** Facts under the name; the mobile is added masked by the screen. */
export const FACTS: { icon: IconName; text: string }[] = [
  { icon: 'idcard', text: 'Voter ID next' },
  { icon: 'calendar', text: `${CUSTOMER.dobLabel} · ${CUSTOMER.age}` },
  { icon: 'mapPin', text: `${CUSTOMER.pin} · ${CUSTOMER.village}` },
];

/** Index of the done "Mobile OTP & consent" row, which links back to the consent screen. */
export const CONSENT_STEP = 1;

export const STEPS: TimelineItem[] = [
  { title: 'Customer captured', subtitle: `${CUSTOMER.capturedOn}, 10:12 · by you`, status: 'done' },
  { title: 'Mobile OTP & consent', subtitle: '10:15 · bureau, Aadhaar eKYC, terms, privacy', status: 'done' },
  { title: 'Aadhaar KYC & live photo', subtitle: 'Your action · Aadhaar OTP, then face match', status: 'current' },
  { title: 'Profile · personal, address, Voter ID, documents', status: 'pending' },
  { title: 'Credit bureau check', status: 'pending' },
  { title: 'Application opened', status: 'pending' },
];
