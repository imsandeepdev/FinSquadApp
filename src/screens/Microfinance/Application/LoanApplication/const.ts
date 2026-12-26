import { IconName } from '../../../../components';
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
  fortnightly: 'Fortnightly instalment',
  weekly: 'Weekly instalment',
};

export const FREQUENCY_HINT: Record<Frequency, string> = {
  monthly: 'Once a month',
  fortnightly: 'Every 2 weeks',
  weekly: 'Every week',
};

/** The four guided parts. Each has a NextStepCard (what to do) and "Next: <next part>" as the primary. */
export const PART_LABELS = ['Scheme', 'People', 'Loan use', 'Review'];
export const PART_CARD = [
  { title: 'Choose the scheme and amount', description: 'Pick a scheme, then set the amount, the tenure and how often she repays.' },
  { title: 'Add the people on the loan', description: 'The co-applicant shares the repayment. The nominee is who gets the insurance claim if something happens to her.' },
  { title: 'Say how the loan will be used', description: 'Fill what this scheme asks and add its documents. Documents can also be added after saving.' },
  { title: 'Check everything, then save', description: 'Read this summary with the customer. Tap a finished part above to change it.' },
];
/** Part with the scheme's documents (a rejected document opens it). */
export const DOCUMENTS_PART = 2;

/** Shown in the quote bar under parts 1-3: where "Next" leads. */
export const LEADS_TO = ['Co-applicant and nominee', 'How the loan will be used', 'Review and save'];
