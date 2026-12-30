import { Frequency } from '../LoanApplication/utils';

/** First instalment: the 2nd Tuesday of the month after disbursal (DEMO_LOAN.firstDue). */
export const FIRST_DUE = new Date(2026, 11, 8);

/** Branch holidays move the due date to the next working day; the amount stays. */
export const BRANCH_HOLIDAYS = [
  {
    date: new Date(2027, 9, 12),
    movedTo: new Date(2027, 9, 13),
    note: '12 Oct 27 is a branch holiday · moved to Wed 13 Oct, amount unchanged',
  },
];

export const SCHEDULE_LABEL: Record<Frequency, string> = {
  monthly: 'Monthly · 2nd Tuesday · Rampur C04',
  fortnightly: 'Fortnightly · Tuesdays · Rampur C04',
  weekly: 'Weekly · Tuesdays · Rampur C04',
};
