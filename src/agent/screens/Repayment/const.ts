import { OFFICER, PEOPLE, TODAY } from '../mock';
import { CollectMember, Receipt } from './types';

/** The meeting the demo is in: Rampur Center 04, Tue 08 Dec 2026. */
export const MEETING = {
  name: 'Rampur Center 04',
  short: 'Rampur C04',
  code: 'RMP-C04',
  dateLong: 'Tue 08 Dec 2026',
  startLabel: 'Tue 08 Dec, 10:00 AM',
};

/** Promise to pay: tomorrow ... 30 days (PTP_DATE_INVALID outside). */
export const PROMISE_MIN = new Date(2026, 11, 9);
export const PROMISE_MAX = new Date(2027, 0, 7);

/** UTRs already booked on this device / synced (UPI_REF_DUPLICATE). */
export const USED_UPI_REFS = ['123456789012', '112233445566'];

export const PARTIAL_REASONS = [
  'Low milk sales',
  'Low income this month',
  'Medical expense',
  'Family function',
  'Business or crop loss',
  'Other',
];

const member = (
  key: keyof typeof PEOPLE,
  loanId: string,
  emiAmount: number,
  extra: Partial<CollectMember> = {},
): CollectMember => {
  const p = PEOPLE[key];
  return {
    name: p.name,
    mobile: p.mobile,
    group: p.group ?? '',
    loanId,
    principal: p.amount ?? 0,
    emiNo: '1 of 24',
    emiAmount,
    due: emiAmount,
    arrears: 0,
    ...extra,
  };
};

/** Laxmi JLG-2 as shown on the center meeting (188); prefill = the state the mockups open with. */
export const MEMBERS = {
  sunita: member('sunita', 'LS2600812', 1586),
  kamla: member('kamla', 'LS2600813', 1322, { prefill: { mode: 'upi', upiRef: '433712908812' } }),
  rekha: member('rekha', 'LS2600814', 1586, { prefill: { mode: 'autopay' } }),
  geeta: member('geeta', 'LS2600816', 1586, {
    prefill: { collected: '1000', denoms: { '500': '2' }, reason: 'Low milk sales', promiseDate: '11/12/2026' },
  }),
  pushpa: member('pushpa', 'LS2600815', 1057),
  usha: member('usha', 'LS2600809', 1216, { emiNo: '3 of 24', arrears: 1216 }),
} satisfies Record<string, CollectMember>;

/** Receipt 191: Geeta's partial cash payment, the default when the screen opens with no params. */
export const DEMO_RECEIPT: Receipt = {
  no: 'OFF-7F2A-0041',
  amount: 1000,
  mode: 'Cash',
  partial: true,
  instalment: '1 of 24',
  customer: PEOPLE.geeta.name,
  loanId: MEMBERS.geeta.loanId,
  time: `${TODAY.short}, 10:31`,
  collectedBy: OFFICER.name,
  balanceCarried: 586,
  promise: 'Fri 11 Dec 2026',
  outstanding: 29600,
  nextDue: '12 Jan · ₹1,586 + ₹586',
  sms: true,
};

/** Demo day of the Home tab and the close-meeting screen. */
export const CASH_IN_HAND = { amount: 11240, limit: 50000, note: 'Bhatpur C01 · deposit by 18:00' };
