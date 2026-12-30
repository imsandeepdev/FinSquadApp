export const SESSION = {
  no: 2,
  of: 3,
  group: 'Durga JLG-3',
  startedAt: '09:12',
  minMinutes: 45,
  /** The timer opens at 38:12 so the demo reads like the mockup. */
  elapsedAtOpen: 38 * 60 + 12,
};

export const TOPICS = [
  { id: 'product', label: 'The loan product' },
  { id: 'interest', label: 'Interest and APR' },
  { id: 'instalment', label: 'Installment, frequency' },
  { id: 'fees', label: 'Insurance and fees' },
  { id: 'kfs', label: 'Reading the KFS' },
  { id: 'grievance', label: 'Grievance contact' },
];

export const TOPICS_COVERED = ['product', 'interest', 'instalment', 'fees'];

export const ATTENDEES = [
  { name: 'Meena Pal', present: true },
  { name: 'Anita Kushwaha', present: true },
  { name: 'Lalti Devi', present: true },
  { name: 'Usha Rawat', present: true },
  { name: 'Phoolwati', present: false },
];

export const NOTE = 'Two members asked about insurance; covered again.';

export const clock = (seconds: number) =>
  `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`;
