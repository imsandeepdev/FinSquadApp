/**
 * The 27 December 2026 final document: after a payment in a meeting the receipt offers the next member, a closed meeting shows the
 * next one (69), My receipts (87) shows whose turn each receipt is, and the helpers behind them.
 */
import ReactTestRenderer from 'react-test-renderer';
import { App, fake, launch, settle } from './helpers/flow';
import { money } from './helpers/fakeMoney';
import { MFI_ROUTES as R } from '../src/common/utils/const';
import { DenominationGrid } from '../src/common/components';
import { groupCollect, hourText, nextMeeting, nextToCollect, receiptWay, shiftDay } from '../src/reduxSaga/Helper/collect/collectHelper';
import { readOnlyFile } from '../src/reduxSaga/Helper/onboarding/onboardingHelper';
import { byCenter } from '../src/agent/screens/Repayment/Collect/const';

jest.useFakeTimers();

const act = (fn: () => unknown) => ReactTestRenderer.act(async () => { fn(); await settle(); });
const sent = (method: string, path: RegExp) => fake.calls.filter(c => c.method === method && path.test(c.path));
const count = (app: App, notes: Record<string, string>) => act(() => app.tree.root.findAllByType(DenominationGrid).pop()!.props.onChange(notes));
const typeOtp = (app: App, value: string) => act(() => app.tree.root.findAll(n => n.props.textContentType === 'oneTimeCode').pop()!.props.onChangeText(value));
const receiptOf = (over: object = {}) => ({ id: 1, receiptNo: 'RCT-00000203', loanId: 8, loanNo: 'LN-8', customerId: 900782, name: 'Meena Kumari', group: 'Durga DF', center: 'Walk 0550', amount: 364, mode: 'CASH', reference: null, collectedAt: '2026-12-22T05:00:00.000Z', status: 'POSTED', turn: 'DEPOSIT', toDeposit: 364, checkedBy: null, checkedAt: null, approvedBy: null, approvedAt: null, ...over });
const oneWaits = () => Object.assign(money().receipts, {
  total: { count: 1, amount: 364, cash: 364, upi: 0 },
  waiting: { deposit: { count: 1, amount: 364 }, count: { count: 0, amount: 0 }, check: { count: 0, amount: 0 }, approve: { count: 0, amount: 0 } },
  items: [receiptOf()],
});
const member = (over: object) => ({ loanId: 1, customerId: 1, name: 'A', due: 100, overdue: 0, paidToday: 0, status: 'DUE', canCollect: true, ...over }) as any;

describe('helpers', () => {
  test('nextToCollect: the members after this one, then round; not the absent, the paid, the blocked or one without a loan', () => {
    const all = [
      member({ loanId: 1, name: 'Asha' }),
      member({ loanId: 2, name: 'Bina' }),
      member({ loanId: 3, name: 'Chand', status: 'ABSENT' }),
      member({ loanId: 4, name: 'Devi', due: 0, paidToday: 100, status: 'PAID' }),
      member({ loanId: 5, name: 'Esha', canCollect: false }),
      member({ loanId: null, name: 'Fiza', due: 0, status: 'NO_LOAN' }),
      member({ loanId: 7, name: 'Gita' }),
    ];
    expect(nextToCollect(all, all[1], true)).toEqual([{ loanId: 7, name: 'Gita' }, { loanId: 1, name: 'Asha' }]);
    expect(nextToCollect(all, all[6], true).map(m => m.name)).toEqual(['Asha', 'Bina']);
  });

  test('nextMeeting: today’s earliest that is not closed and not this center', () => {
    const today = [
      { centerId: 3, name: 'C', time: '14:00', status: 'SCHEDULED' },
      { centerId: 1, name: 'A', time: '09:00', status: 'CLOSED' },
      { centerId: 2, name: 'B', time: '11:00', status: 'SCHEDULED' },
    ] as any;
    expect(nextMeeting({ today, upcoming: [] }, 1)?.name).toBe('B');
    expect(nextMeeting({ today, upcoming: [] }, 2)?.name).toBe('C');
    expect(nextMeeting({ today: [today[1]], upcoming: [] }, 9)).toBeNull();
    expect(nextMeeting(null, 1)).toBeNull();
  });

  test('receiptWay: cash has six steps, UPI four; the turn is "now", all done when no turn is left', () => {
    const base = { collectedAt: '2026-12-22T05:00:00.000Z', checkedBy: null, approvedBy: null, toDeposit: 0 };
    const cash = receiptWay({ ...base, mode: 'CASH', turn: 'COUNT' });
    expect(cash).toHaveLength(6);
    expect(cash.map(s => s.state)).toEqual(['done', 'done', 'now', 'later', 'later', 'later']);
    const upi = receiptWay({ ...base, mode: 'UPI', turn: 'CHECK' });
    expect(upi).toHaveLength(4);
    expect(upi.map(s => s.state)).toEqual(['done', 'now', 'later', 'later']);
    expect(receiptWay({ ...base, mode: 'UPI', turn: null }).every(s => s.state === 'done')).toBe(true);
    expect(receiptWay({ ...base, mode: 'CASH', turn: 'DEPOSIT', toDeposit: 1200 }).find(s => s.state === 'now')!.note).toBe('₹1,200 is still with you');
  });

  test('shiftDay crosses month and year; hourText reads a 24 hour time', () => {
    expect(shiftDay('2026-12-31', 1)).toBe('2027-01-01');
    expect(shiftDay('2027-03-01', -1)).toBe('2027-02-28');
    expect([hourText('09:00'), hourText('18:30'), hourText('00:15'), hourText('12:00')]).toEqual(['9 AM', '6:30 PM', '12:15 AM', '12 PM']);
  });

  test('the first step of a receipt shows the day on this phone, not the day in UTC', () => {
    const justAfterMidnight = new Date(2026, 11, 23, 0, 30).toISOString();
    expect(receiptWay({ mode: 'UPI', turn: null, toDeposit: 0, collectedAt: justAfterMidnight, checkedBy: null, approvedBy: null })[0].note).toBe('23 Dec 2026');
  });

  test('groupCollect: on when a member can pay; else the first day, or the approval it waits for, or nothing', () => {
    expect(groupCollect([member({})], true)).toEqual({ can: true, why: null });
    expect(groupCollect([member({ canCollect: false, collectFrom: '2027-01-14' }), member({ canCollect: false, collectFrom: '2027-01-07' })], true)).toEqual({ can: false, why: 'Collect from 7 Jan 2027' });
    expect(groupCollect([member({ canCollect: false, pendingAmount: 182 })], true)).toEqual({ can: false, why: 'Collect after approval' });
    expect(groupCollect([member({ loanId: null, due: 0, status: 'NO_LOAN' })], true)).toEqual({ can: false, why: null });
  });

  test('byCenter: a center with two groups has a part for each; "left" has the overdue in it, "in" only when something came', () => {
    const item = (over: object) => ({ loanId: 1, name: 'A', center: 'Walk', group: 'G1', meetingTime: '10:00', paidToday: 0, dueToday: 0, overdue: 0, ...over }) as any;
    const parts = byCenter([item({ overdue: 433.5 }), item({ overdue: 432.5 }), item({ group: 'G2', paidToday: 975, dueToday: 100 }), item({ center: 'Solo', group: 'G9', overdue: 50 })]);
    expect(parts.map(p => [p.title, p.money])).toEqual([['Walk · G1', '₹866 left'], ['Walk · G2', '₹975 in, ₹100 left'], ['Solo', undefined]]);
  });

  test('readOnlyFile: only an explicit canEdit false; an older server that sends none may edit', () => {
    expect(readOnlyFile({ customer: { canEdit: false } } as any)).toBe(true);
    expect(readOnlyFile({ customer: { canEdit: true } } as any)).toBe(false);
    expect(readOnlyFile({ customer: {} } as any)).toBe(false);
    expect(readOnlyFile(null)).toBe(false);
  });
});

describe('screens', () => {
  test('receipt after a payment taken from the meeting: "Next: name" opens that member’s loan', async () => {
    const app = await launch(R.LOAN_ACCOUNT, { loanId: 8, queue: [{ loanId: 8, name: 'Bina Yadav' }] });
    await app.press('Collect payment');
    await count(app, { '100': '3', coins: '64' });
    await app.press('Save ₹364');
    expect(app.see('Next: Bina Yadav')).toBe(true);
    const reads = sent('GET', /\/loans\/8$/).length;
    await app.press('Next: Bina Yadav');
    app.expectRoute(R.LOAN_ACCOUNT);
    expect(sent('GET', /\/loans\/8$/).length).toBeGreaterThan(reads); // the next loan is read (60)
    expect(app.see('Next: Bina Yadav')).toBe(false); // the queue is used up
    await app.unmount();
  });

  test('no queue (opened from the Collect list): no Next button on the receipt', async () => {
    const app = await launch(R.LOAN_ACCOUNT, { loanId: 8 });
    await app.press('Collect payment');
    await count(app, { '100': '3', coins: '64' });
    await app.press('Save ₹364');
    expect(app.see('View the receipt')).toBe(true);
    expect(app.text()).not.toMatch(/Next: [A-Z]/); // "Next: deposit ₹… cash" is the cash step, not a member
    await app.unmount();
  });

  test('a closed meeting shows the next meeting of today (69) and opens it', async () => {
    const app = await launch(R.CENTER_MEETING, { centerId: 6 }, { setup: () => {
    const m = money();
    m.meetings.today.push({ ...m.meetings.today[0], centerId: 7, name: 'Walk 0700', time: '11:30', status: 'SCHEDULED', collected: 0, due: 500, overdue: 0 });
    Object.assign(m.meeting, { canMark: false, canClose: false, closing: { closedAt: '2026-12-22T06:00:00.000Z', cashCounted: 80, cashReceipts: 80, reason: null, denominations: {}, late: { count: 0, amount: 0 }, closedBy: null } });
    } });
    expect(app.see('Next meeting: Walk 0700')).toBe(true);
    expect(app.see('11:30 · ₹500 to collect')).toBe(true);
    await app.press('Next meeting: Walk 0700');
    expect(sent('GET', /\/meetings\/7$/).length).toBe(1);
    await app.unmount();
  });

  test('My receipts (87): by day with the totals, Waiting asks view=waiting, a receipt opens its way', async () => {
    const app = await launch(R.MY_RECEIPTS, undefined, { setup: () => Object.assign(money().receipts, {
      total: { count: 1, amount: 364, cash: 364, upi: 0 },
      waiting: { deposit: { count: 1, amount: 364 }, count: { count: 0, amount: 0 }, check: { count: 0, amount: 0 }, approve: { count: 0, amount: 0 } },
      items: [{ id: 1, receiptNo: 'RCT-00000203', loanId: 8, loanNo: 'LN-8', customerId: 900782, name: 'Meena Kumari', group: 'Durga DF', center: 'Walk 0550', amount: 364, mode: 'CASH', reference: null, collectedAt: '2026-12-22T05:00:00.000Z', status: 'POSTED', turn: 'DEPOSIT', toDeposit: 364, checkedBy: null, checkedAt: null, approvedBy: null, approvedAt: null }],
    }) });
    expect(app.see('Taken this day')).toBe(true);
    expect(app.see('Meena Kumari')).toBe(true);
    await app.press('Waiting');
    expect(JSON.stringify(sent('GET', /\/mobile\/receipts/).pop())).toMatch(/waiting/);
    expect(app.see('Whose turn')).toBe(true);
    await app.press('Meena Kumari');
    expect(app.see('₹364 is still with you')).toBe(true);
    expect(app.see('Open the loan')).toBe(true);
    await app.unmount();
  });
  test('My receipts shows only the answer to its own question: a failed Waiting does not put the day’s list under that title', async () => {
    const app = await launch(R.MY_RECEIPTS, undefined, { setup: oneWaits });
    expect(app.see('Taken this day')).toBe(true);
    fake.api().failNext.set('GET /mobile/receipts', 'network');
    await app.press('Waiting');
    expect(app.see('Could not refresh')).toBe(true);
    expect(app.see('Waiting for the branch')).toBe(false);
    expect(app.see('Meena Kumari')).toBe(false);
    await app.press('By day'); // the way back stays
    expect(app.see('Taken this day')).toBe(true);
    await app.unmount();
  });

  test('"Next: name" is for the payment just taken, not for an old receipt opened from Payments', async () => {
    const app = await launch(R.LOAN_ACCOUNT, { loanId: 8, queue: [{ loanId: 8, name: 'Bina Yadav' }] });
    await app.press('Collect payment');
    await count(app, { '100': '3', coins: '64' });
    await app.press('Save ₹364');
    expect(app.see('Next: Bina Yadav')).toBe(true);
    await act(() => app.tree.root.findAll(n => n.props.title === 'Receipt' || n.props.title === 'Received · pending').filter(n => typeof n.props.onClose === 'function').pop()!.props.onClose());
    await app.press('RCT-00000203');
    expect(app.see('View the receipt')).toBe(true);
    expect(app.see('Next: Bina Yadav')).toBe(false);
    await app.unmount();
  });

  test('409 PAYMENT_WAITING: the message under the amount, the sheet stays, and the loan is read again (60)', async () => {
    const app = await launch(R.LOAN_ACCOUNT, { loanId: 8 });
    await app.press('Collect payment');
    await count(app, { '100': '3', coins: '64' });
    const reads = sent('GET', /\/loans\/8$/).length;
    const text = 'The last payment waits for the branch: the next instalment can be taken once it shows as Paid';
    fake.api().failNext.set('POST /mobile/loans/8/payments', [409, { error: text, code: 'PAYMENT_WAITING', fields: { amount: text }, most: 0 }]);
    await app.press('Save ₹364');
    expect(app.tree.root.findAll(n => n.props.title === 'Amount received' && n.props.errorMessage === text).length).toBeGreaterThan(0);
    expect(app.see('RCT-00000203')).toBe(false);
    expect(sent('GET', /\/loans\/8$/).length).toBe(reads + 1);
    await app.unmount();
  });

  test('pay-off while the customer may still return the loan: the sheet says so first', async () => {
    const app = await launch(R.LOAN_ACCOUNT, { loanId: 8 }, { setup: () => Object.assign(money().loan, { returnableUntil: '2026-12-30' }) });
    await app.press('Pay off loan');
    expect(app.see('The customer may still return this loan')).toBe(true);
    expect(app.text()).toMatch(/Until 30 Dec 2026/);
    await app.unmount();
  });

  test('meeting: Deposit only while cash of one of its members is still with the officer (87)', async () => {
    const quiet = () => Object.assign(money().meeting, { canMark: false, canClose: false });
    const none = await launch(R.CENTER_MEETING, { centerId: 6 }, { setup: quiet });
    await expect(none.press('Deposit', { exact: true })).rejects.toThrow(/No pressable/);
    await none.unmount();
    const app = await launch(R.CENTER_MEETING, { centerId: 6 }, { setup: () => { quiet(); oneWaits(); } });
    await app.press('Deposit', { exact: true });
    app.expectRoute(R.CASH);
    await app.unmount();
  });

  test('center: Past meetings (88) are listed', async () => {
    const app = await launch(R.CENTER_DETAIL, { centerId: 6 }, { stage: null, setup: () => { for (let i = 0; i < 6; i++) fake.seedCenter({ status: 'Active' }); } });
    expect(app.see('Past meetings')).toBe(true);
    expect(sent('GET', /\/meetings\/6\/history$/).length).toBeGreaterThan(0);
    await app.unmount();
  });

  test('center form: 409 MEETING_TIME_TAKEN shows under the time and the form stays', async () => {
    const text = 'Rampur Mahila already meets on that day at 10:00. Choose another time or day';
    const form = await launch(R.CENTER_FORM, undefined, { stage: null });
    await act(() => form.tree.root.findAll(n => n.props.title === 'Center name' && n.props.onChangeText).pop()!.props.onChangeText('Naya Kendra'));
    await form.type('e.g. Panchayat bhawan', 'Panchayat bhawan');
    await act(() => form.tree.root.findAll(n => n.props.title === 'Village *' && n.props.onSelect).pop()!.props.onSelect('8'));
    await form.press('Next: meeting');
    fake.api().failNext.set('POST /mobile/centers', [409, { error: text, code: 'MEETING_TIME_TAKEN', fields: { meetingTime: text } }]);
    await form.press('Create center');
    expect(form.see(text)).toBe(true);
    form.expectRoute(R.CENTER_FORM);
    await form.unmount();
  });

  test('new customer: after "Already a LoanSetu customer" another number can be verified', async () => {
    const app = await launch(R.NEW_CUSTOMER, undefined, { stage: null });
    await app.type('12 digits', fake.AADHAAR);
    await app.press('Send OTP');
    await typeOtp(app, fake.OTP);
    fake.api().failNext.set('POST /mobile/aadhaar/verify', [409, { error: 'This Aadhaar is a customer of another officer', code: 'DUPLICATE_AADHAAR' }]);
    await app.press('Verify OTP');
    expect(app.see('Already a LoanSetu customer')).toBe(true);
    await app.press('Change number');
    expect(app.see('Already a LoanSetu customer')).toBe(false);
    await app.type('12 digits', fake.AADHAAR);
    await app.press('Send OTP');
    await typeOtp(app, fake.OTP);
    await app.press('Verify OTP');
    expect(app.see('From the Aadhaar')).toBe(true);
    await app.unmount();
  });

  test('another officer’s customer (canEdit false): the file shows, with who may work on it and no next step', async () => {
    const FIRST_ID = 1649; // the fake server's first customer
    const app = await launch(R.CUSTOMER_ONBOARDING, { customerId: FIRST_ID }, { stage: null, setup: () => { const r = fake.seedCustomer('consented'); expect(r.id).toBe(FIRST_ID); r.theirs = true; } });
    expect(app.see('Only Ravi Kumar can work on this file.')).toBe(true);
    await app.unmount();
  });
});
