import { MEMBERS } from '../src/screens/Microfinance/Repayment/const';
import { buildReceipt } from '../src/screens/Microfinance/Repayment/CollectPayment/receipt';
import { CollectForm } from '../src/screens/Microfinance/Repayment/types';

const form = (over: Partial<CollectForm>): CollectForm => ({
  collected: '0', mode: 'cash', upiRef: '', denoms: {}, paidBy: 'self', reason: '', promiseDate: '', sms: true, ...over,
});

test('partial cash: balance, promise and outstanding match mockup 191', () => {
  const r = buildReceipt(MEMBERS.geeta, form({ collected: '1000', promiseDate: '11/12/2026' }), 'OFF-7F2A-0041');
  expect(r).toMatchObject({ partial: true, balanceCarried: 586, promise: 'Fri 11 Dec 2026', outstanding: 29600, nextDue: '12 Jan · ₹1,586 + ₹586' });
});

test('full UPI: nothing carried forward', () => {
  const r = buildReceipt(MEMBERS.kamla, form({ collected: '1322', mode: 'upi' }));
  expect(r).toMatchObject({ mode: 'UPI', partial: false, balanceCarried: 0, promise: undefined, nextDue: '12 Jan · ₹1,322' });
});
