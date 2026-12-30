import { IconName } from '../../../../common/components';
import { Frequency } from './utils';

/** The last purpose of every scheme: the app adds it, the server asks a purposeNote with it. */
export const OTHER = 'Other';
export const PURPOSE_NOTE_MIN = 5;

/** The co-applicant's age (20). */
export const CO_APPLICANT_MIN_AGE = 18;
export const CO_APPLICANT_MAX_AGE = 70;
export const NOMINEE_MIN_AGE = 18;

/** Tile icon by scheme code; any other scheme gets the file icon. */
export const SCHEME_ICON: Record<string, IconName> = { MF_INCOME_GEN: 'store', MF_AGRI_KISAN: 'sprout', MF_EMERGENCY: 'alert' };

export const FREQUENCIES: { label: string; value: Frequency }[] = [
  { label: 'Weekly', value: 'weekly' },
  { label: 'Fortnightly', value: 'fortnightly' },
  { label: 'Monthly', value: 'monthly' },
];

/** Label of the big number in the quote bar. */
export const QUOTE_LABEL: Record<Frequency, string> = {
  monthly: 'Monthly EMI',
  fortnightly: 'Fortnightly installment',
  weekly: 'Weekly installment',
};

export const FREQUENCY_HINT: Record<Frequency, string> = {
  monthly: 'Once a month',
  fortnightly: 'Every 2 weeks',
  weekly: 'Every week',
};

/** The three guided steps (25 Dec 2026). Each has a NextStepCard (what to do) and "Next: <next step>" as the primary. */
export const PART_LABELS = ['Scheme & use', 'People', 'Documents'];
export const PART_CARD = [
  { title: 'Choose the scheme and amount', description: 'Pick a scheme, then the amount, the tenure, how often she repays, the purpose, the insurance and how the loan is used.' },
  { title: 'Add the people on the loan', description: 'The co-applicant shares the repayment. The nominee is who gets the insurance claim if something happens to her.' },
  { title: 'Check the installment, add the documents, then save', description: 'Read this summary with the customer. Documents can also be added after saving.' },
];
/** Step with the scheme's documents (a rejected document opens it). */
export const DOCUMENTS_PART = 2;

/** Shown in the quote bar under steps 1 and 2: where "Next" leads. */
export const LEADS_TO = ['Co-applicant and nominee', 'Installment and documents'];
export const COVER_LABEL = { NONE: 'No', SINGLE: 'Single', DOUBLE: 'Double' } as const;
export const AADHAAR_LAST4 = /^\d{4}$/;
