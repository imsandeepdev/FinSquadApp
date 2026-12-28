import { DEMO_LOAN, PEOPLE } from '../../mock';

/** Largest instalment rounded up to the next ₹100 (S49 rule): 1,590 -> 1,600. */
export const MAX_DEBIT = Math.ceil(Math.max(DEMO_LOAN.emi, DEMO_LOAN.lastEmi) / 100) * 100;

export const MANDATE = {
  borrower: PEOPLE.rekha,
  account: 'SBI · XXXXXX3307',
  /** Name the bank returns for the UPI id. */
  nameAtBank: 'REKHA BIND',
  firstDebit: 'Tue 08 Dec 2026',
  start: '08 Dec 2026',
  ends: '14 Feb 2029',
  linkSentAt: '10:22',
};

export type MandateType = 'upi' | 'enach';

export const TYPE_OPTIONS = [
  { label: 'UPI AutoPay', value: 'upi' },
  { label: 'e-NACH', value: 'enach' },
];

export const TYPE_COPY: Record<MandateType, { label: string; hint: string; approves: string; info: string }> = {
  upi: {
    label: 'UPI AutoPay',
    hint: 'UPI AutoPay has a limit for each debit · e-NACH for any amount',
    approves: 'Customer approves in her UPI app',
    info: 'Rekha opens the SMS link or her UPI app and approves with her UPI PIN.',
  },
  enach: {
    label: 'e-NACH',
    hint: 'UPI AutoPay has a limit for each debit · e-NACH for any amount',
    approves: 'Customer approves with net banking or debit card',
    info: 'Rekha opens the SMS link and authorises the debit with net banking or her debit card.',
  },
};

export const UPI_ID = 'rekha.bind@oksbi';
export const UPI_PATTERN = /^[\w.-]{2,}@[a-z]{2,}$/i;
