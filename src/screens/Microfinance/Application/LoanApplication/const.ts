import { Frequency } from './utils';
import { Nominee, Scheme, Utilisation } from './types';

export const SCHEMES: Scheme[] = [
  { value: 'income', name: 'Income Generation', icon: 'store', min: 10000, max: 50000, tenures: [12, 18, 24] },
  { value: 'agri', name: 'Agri / Kisan', icon: 'sprout', min: 10000, max: 50000, tenures: [12, 18, 24] },
  { value: 'emergency', name: 'Emergency', icon: 'alert', min: 2000, max: 10000, tenures: [6, 9, 12] },
];

export const AMOUNT_STEP = 1000;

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
  monthly: 'Customer’s choice · Rampur Center 04 meets monthly',
  fortnightly: 'Every 2 weeks',
  weekly: 'Every week',
};

export const PURPOSES = [
  'Dairy – buffalo / cow',
  'Goat / sheep rearing',
  'Kirana / small shop',
  'Tailoring',
  'Vegetable vending',
  'Farm inputs',
  'Other',
];

export const NOMINEE_RELATIONS = ['Spouse', 'Son', 'Daughter', 'Mother', 'Father', 'Other'];
export const GUARDIAN_RELATIONS = ['Father', 'Mother', 'Grandparent', 'Uncle / Aunt', 'Other'];

/** What the officer typed when the nominee is someone else (mockup 141: a minor with a guardian). */
export const OTHER_NOMINEE: Nominee = {
  name: 'Rahul Yadav',
  dob: '14/03/2012',
  relation: 'Son',
  mobile: '',
  guardianName: 'Ramesh Yadav',
  guardianRelation: 'Father',
};

export const INITIAL_UTILISATION: Utilisation = {
  asset: 'Murrah buffalo, 1 no.',
  quotation: '45000',
  own: '15000',
  supplier: 'Ram Pashu Mela',
  extraIncome: '3500',
};

/** The four guided parts. Each has a NextStepCard (what to do) and "Next: <next part>" as the primary. */
export const PART_LABELS = ['Scheme', 'People', 'Loan use', 'Review'];
export const PART_CARD = [
  { title: 'Choose the scheme and amount', description: 'Pick a scheme, then set the amount, the tenure and how often she repays.' },
  { title: 'Add the co-applicant and nominee', description: 'The co-applicant shares the repayment. The nominee is who gets the insurance claim if something happens to her.' },
  { title: 'Say how the loan will be used', description: 'Name the asset or activity, the quotation and her own contribution.' },
  { title: 'Check everything, then save', description: 'Read this summary with the customer. Tap a finished part above to change it.' },
];

/** Shown in the quote bar under parts 1-3: where "Next" leads. */
export const LEADS_TO = ['Co-applicant and nominee', 'How the loan will be used', 'Review and save'];
