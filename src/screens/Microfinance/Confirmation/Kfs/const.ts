import { PEOPLE } from '../../mock';

export type Phase = 'kfs' | 'consent' | 'otp';
export const PHASES: Phase[] = ['kfs', 'consent', 'otp'];
export const PART_LABELS = ['Read terms', 'Consents', 'OTP & sign'];

/** Hindi is only a language option here; the app UI stays English. */
export const LANGUAGES = ['English', 'Hindi'];

export const RELATIONS = ['Husband', 'Wife', 'Son', 'Daughter', 'Father', 'Mother', 'Other'];
export const NOMINEE = { name: PEOPLE.ramesh.name, relation: 'Husband' };

export const OTP_RESEND_SECONDS = 24;
export const GROUP_NAME = 'Laxmi JLG-2';

/** The four consents the borrower ticks; the group one cannot be skipped (joint liability). */
export const CONSENTS = [
  { key: 'kfs', label: (lang: string) => `KFS read and explained to me in ${lang}`, tag: 'kfs-explained-v1', short: 'kfs-explained' },
  { key: 'insurance', label: () => 'I agree to credit-life insurance enrolment', tag: 'insurance-v1', short: 'insurance' },
  { key: 'bureau', label: () => 'I authorise credit bureau checks and reporting', tag: 'bureau-reporting-v1', short: 'bureau' },
  { key: 'joint', label: () => 'I accept joint liability with my group members', tag: 'joint-liability-v1', short: 'joint liability' },
] as const;
export type ConsentKey = (typeof CONSENTS)[number]['key'];

export const hhmm = (d = new Date()) => `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
