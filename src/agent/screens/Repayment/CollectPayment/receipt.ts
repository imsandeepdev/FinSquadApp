import { formatINR } from '../../../../common/utils/format';
import { OFFICER, TODAY } from '../../mock';
import { CollectForm, CollectMember, PayMode, Receipt } from '../types';

export const MODE_LABEL: Record<PayMode, string> = { cash: 'Cash', upi: 'UPI', autopay: 'Autopay' };

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** "11/12/2026" -> "Fri 11 Dec 2026". */
export const promiseLabel = (ddmmyyyy: string): string => {
  const [d, m, y] = ddmmyyyy.split('/').map(Number);
  return `${DAYS[new Date(y, m - 1, d).getDay()]} ${String(d).padStart(2, '0')} ${MONTHS[m - 1]} ${y}`;
};

/** Offline receipt numbers run in sequence per device; OFF-7F2A-0041 is the first one of the demo. */
let sequence = 40;
export const nextReceiptNo = (): string => `OFF-7F2A-${String(++sequence).padStart(4, '0')}`;

const MONTHLY_INTEREST = 0.02; // 24 % reducing, monthly

/** Interest is allocated first (audit: outstanding ₹29,600 after ₹1,000 on ₹30,000). */
export const buildReceipt = (member: CollectMember, form: CollectForm, no = nextReceiptNo()): Receipt => {
  const amount = Number(form.collected) || 0;
  const balance = Math.max(member.due - amount, 0);
  const interest = Math.round(member.principal * MONTHLY_INTEREST);
  return {
    no,
    amount,
    mode: MODE_LABEL[form.mode],
    partial: balance > 0,
    instalment: member.emiNo,
    customer: member.name,
    loanId: member.loanId,
    time: `${TODAY.short}, 10:31`,
    collectedBy: OFFICER.name,
    balanceCarried: balance,
    promise: balance > 0 ? promiseLabel(form.promiseDate) : undefined,
    outstanding: member.principal - Math.max(amount - interest, 0),
    nextDue: `12 Jan · ${formatINR(member.emiAmount)}${balance > 0 ? ` + ${formatINR(balance)}` : ''}`,
    sms: form.sms,
  };
};
