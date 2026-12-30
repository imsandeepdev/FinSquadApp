/**
 * The 22 December 2026 additions against the fake agent API, seeded with the backend's own sample answers: the promise on a short
 * payment and the Autopay result (59, 60, 61), pay-off (67, 68), center meetings with attendance and closing (69 to 72), and the
 * rule that an answer arriving after the agent left the screen does not move the app.
 */
import { RefreshControl } from 'react-native';
import ReactTestRenderer from 'react-test-renderer';
import { App, fake, launch, settle } from './helpers/flow';
import { money } from './helpers/fakeMoney';
import samples from './helpers/moneySamples.json';
import { MFI_ROUTES as R } from '../src/common/utils/const';
import { AppDatePicker, DenominationGrid } from '../src/common/components';
import { keepPending, loadPending } from '../src/reduxSaga/Config';
import { pendingPaymentKey } from '../src/reduxSaga/Helper/collect/collectHelper';

jest.useFakeTimers();

const LOAN = 8;
const CENTER = 6;
const act = (fn: () => unknown) => ReactTestRenderer.act(async () => { fn(); await settle(); });
const sent = (method: string, path: RegExp) => fake.calls.filter(c => c.method === method && path.test(c.path));
const stuck = (app: App, label: string) => expect(app.press(label)).rejects.toThrow(/disabled/);
const count = (app: App, notes: Record<string, string>) => act(() => app.tree.root.findAllByType(DenominationGrid).pop()!.props.onChange(notes));
const amount = (app: App, value: string) =>
  act(() => app.tree.root.findAll(n => n.props.title === 'Amount received' && n.props.onChangeText).pop()!.props.onChangeText(value));
const holdAnswer = (path: RegExp) => {
  const real = globalThis.fetch;
  let release!: () => void;
  const gate = new Promise<void>(ok => { release = ok; });
  (globalThis as any).fetch = async (url: string, init: any) => {
    const answer = await real(url, init);
    if (path.test(url)) {
      (globalThis as any).fetch = real;
      await gate;
    }
    return answer;
  };
  return release;
};

beforeEach(async () => {
  await keepPending(pendingPaymentKey(fake.USER.id, LOAN), null);
});

describe('promise on a short payment (61) and the Autopay result (60)', () => {
  test('less than dueNow: reason and day are asked, the promise goes in the body and shows on the loan and the receipt', async () => {
    const app = await launch(R.LOAN_ACCOUNT, { loanId: LOAN });
    await app.press('Collect payment');
    await amount(app, '100');
    await count(app, { '100': '1' });
    expect(app.see('Stays due ₹264')).toBe(true);
    await stuck(app, 'Save ₹100');
    expect(app.see('Choose why the rest is not paid')).toBe(true);
    await app.press('Wages are late');
    await stuck(app, 'Save ₹100');
    await act(() => app.tree.root.findAll(n => n.type === AppDatePicker).pop()!.props.onChange('26/12/2026'));
    await app.press('Save ₹100');
    expect(sent('POST', /payments$/).pop()!.body).toEqual({
      amount: 100, mode: 'CASH', paidBy: 'SELF', denominations: { '100': 1 }, clientRef: expect.any(String), promise: { reason: 'LATE_WAGES', date: '2026-12-26' },
    });
    expect(app.see('Promised ₹264 by 26/12/2026')).toBe(true);
    expect(app.see('Wages are late')).toBe(true); // on the receipt
    await app.unmount();
  });

  test('the full amount needs no promise; the server asking for one keeps nothing and reads the loan again', async () => {
    const app = await launch(R.LOAN_ACCOUNT, { loanId: LOAN }, {
      setup: () => fake.api().failNext.set('POST /mobile/loans/8/payments', [400, { error: '₹264 stays due: ask why', code: 'PROMISE_REQUIRED' }]),
    });
    await app.press('Collect payment');
    expect(app.see('Stays due')).toBe(false);
    await count(app, { '100': '3', coins: '64' });
    const reads = sent('GET', /\/loans\/8$/).length;
    await app.press('Save ₹364');
    expect(app.see('₹264 stays due: ask why')).toBe(true);
    expect(await loadPending(pendingPaymentKey(fake.USER.id, LOAN))).toBeNull();
    expect(sent('GET', /\/loans\/8$/).length).toBe(reads + 1);
    await app.unmount();
  });

  test('Autopay at the bank: no Collect and no Pay off; failed: the bank’s reason and Collect again', async () => {
    const atBank = await launch(R.LOAN_ACCOUNT, { loanId: LOAN }, {
      setup: () => Object.assign(money().loan, { canCollect: false, canPayOff: false, blocked: 'an Autopay of ₹1.5 is at the bank; wait for its result', autopay: { status: 'SENT', amount: 1.5, reason: null, sentAt: '2026-12-22T15:49:25.773Z' } }),
    });
    expect(atBank.see('Autopay of ₹1.50 is at the bank')).toBe(true);
    expect(atBank.see('Collect payment')).toBe(false);
    expect(atBank.see('Pay off loan')).toBe(false);
    await atBank.unmount();

    const failed = await launch(R.LOAN_ACCOUNT, { loanId: LOAN }, {
      setup: () => Object.assign(money().loan, { autopay: { status: 'FAILED', amount: 1.5, reason: 'insufficient balance', sentAt: '2026-12-22T15:49:25.773Z' } }),
    });
    expect(failed.see('Autopay failed')).toBe(true);
    expect(failed.see('insufficient balance')).toBe(true);
    expect(failed.see('Collect payment')).toBe(true);
    await failed.unmount();
  });
});

describe('pay-off (67, 68)', () => {
  test('today’s amount, locked; the loan closes as paid off with the interest waived, and no button is left', async () => {
    const app = await launch(R.LOAN_ACCOUNT, { loanId: LOAN });
    await app.press('Pay off loan');
    expect(sent('GET', /\/loans\/8\/payoff$/)).toHaveLength(1);
    expect(app.see('Interest waived')).toBe(true);
    expect(app.see('Charge for paying early')).toBe(true);
    const box = app.tree.root.findAll(n => n.props.title === 'Amount received' && n.props.onChangeText).pop()!;
    expect(box.props.locked).toBe(true);
    await stuck(app, 'Take ₹15,043.08 and close the loan');
    await count(app, { '500': '30', coins: '43.08' });
    await app.press('Take ₹15,043.08 and close the loan');
    const body = sent('POST', /\/payoff$/).pop()!.body;
    expect(body).toEqual({ amount: 15043.08, mode: 'CASH', paidBy: 'SELF', denominations: { '500': 30, coins: 43.08 }, clientRef: expect.any(String) });
    expect(app.see('Loan paid off')).toBe(true);
    expect(app.see('interest waived')).toBe(true);
    expect(app.see('Collect payment')).toBe(false);
    expect(app.see('Pay off loan')).toBe(false);
    expect(await loadPending(pendingPaymentKey(fake.USER.id, LOAN))).toBeNull();
    await app.unmount();
  });

  test('the answer is lost: it is kept as a pay-off and sent again to 68 with the same clientRef; one receipt', async () => {
    const app = await launch(R.LOAN_ACCOUNT, { loanId: LOAN });
    await app.press('Pay off loan');
    money().loseAnswer = true;
    await count(app, { '500': '30', coins: '43.08' });
    await app.press('Take ₹15,043.08 and close the loan');
    const kept: any = await loadPending(pendingPaymentKey(fake.USER.id, LOAN));
    expect(kept).toMatchObject({ payoff: true, amount: 15043.08 });
    expect(app.see('No answer yet for the last payment')).toBe(true);
    await app.press('Check the last payment');
    const posts = sent('POST', /\/payoff$/);
    expect(posts).toHaveLength(2);
    expect(posts[1].body).toEqual(posts[0].body);
    expect(posts[1].body.payoff).toBeUndefined();
    expect(sent('POST', /payments$/)).toHaveLength(0);
    expect(app.see('The pay-off was already saved')).toBe(true);
    expect(money().payments.size).toBe(1);
    await app.unmount();
  });

  test('the amount changed (another day): the sheet closes and today’s amount is read again', async () => {
    const app = await launch(R.LOAN_ACCOUNT, { loanId: LOAN });
    await app.press('Pay off loan');
    money().payoffQuote.total = 15050;
    await count(app, { '500': '30', coins: '43.08' });
    await app.press('Take ₹15,043.08 and close the loan');
    expect(app.see('The loan closes with exactly ₹15050 today')).toBe(true);
    expect(sent('GET', /\/loans\/8\/payoff$/)).toHaveLength(2);
    expect(app.see('Take ₹15,043.08')).toBe(false);
    expect(await loadPending(pendingPaymentKey(fake.USER.id, LOAN))).toBeNull();
    await app.unmount();
  });
});

describe('pay-off answers 502', () => {
  test.each([
    ['MANDATE_CANCEL_FAILED: the Autopay was not cancelled, no money was taken, nothing is kept', 'MANDATE_CANCEL_FAILED', false],
    ['any other 502: it may have been saved, so it is kept', 'BAD_GATEWAY', true],
  ])('%s', async (_name, code, keeps) => {
    const app = await launch(R.LOAN_ACCOUNT, { loanId: LOAN }, {
      setup: () => fake.api().failNext.set('POST /mobile/loans/8/payoff', [502, { error: 'Autopay could not be cancelled, try again', code }]),
    });
    await app.press('Pay off loan');
    await count(app, { '500': '30', coins: '43.08' });
    await app.press('Take ₹15,043.08 and close the loan');
    expect(!!(await loadPending(pendingPaymentKey(fake.USER.id, LOAN)))).toBe(keeps);
    expect(app.see('No answer yet for the last payment')).toBe(keeps);
    if (!keeps) expect(app.see('Autopay could not be cancelled, try again')).toBe(true); // the sheet stays with the message
    await app.unmount();
  });
});

describe('center meetings (69 to 72)', () => {
  test('Collect rows: the promise and a failed Autopay show as chips', async () => {
    const list = JSON.parse(JSON.stringify(samples.collections));
    Object.assign(list.items[0], {
      promise: { date: '2026-12-26', amount: 326, reason: 'Wages are late', status: 'BROKEN' },
      autopay: { status: 'FAILED', amount: 182, reason: 'insufficient balance', sentAt: '2026-12-22T15:49:25.773Z' },
    });
    const app = await launch('MainApp');
    fake.api().failNext.set('GET /mobile/collections', [200, list]); // after Home has read its own
    await app.press('Collect', { exact: true });
    expect(app.see('Promised ₹326 by 26/12/2026 · broken')).toBe(true);
    expect(app.see('Autopay failed')).toBe(true);
    await app.unmount();
  });

  test('Collect: today’s meetings as tickets and the next 7 days; a ticket opens the meeting with money by group', async () => {
    const app = await launch('MainApp');
    await app.press('Collect', { exact: true });
    expect(app.see('Today’s meetings')).toBe(true);
    expect(app.see('Next 7 days')).toBe(true); // this server sends no `others`
    expect(app.see('Center PLT360')).toBe(true);
    expect(app.see('Closed')).toBe(true);
    for (const t of ['To collect', 'Received', 'Left', 'Overdue list', 'My receipts']) expect([t, app.see(t)]).toEqual([t, true]);
    await ReactTestRenderer.act(async () => {
      app.tree.root.findAll(n => n.props.accessibilityLabel === 'Walk 0550, Closed' && typeof n.props.onPress === 'function').pop()!.props.onPress();
      await settle();
    });
    app.expectRoute(R.CENTER_MEETING);
    expect(app.text()).toMatch(/₹[\d,]+ of ₹[\d,]+ is in/); // received of what was to collect today
    expect(app.see('Durga DF')).toBe(true);
    await app.unmount();
  });

  test('mark attendance, close with the cash: a different count needs the reason; closed shows the card and Deposit cash', async () => {
    const app = await launch(R.CENTER_MEETING, { centerId: CENTER });
    expect(app.see('Mark who came: 2 left')).toBe(true);
    expect(app.see('Close meeting')).toBe(false);
    await app.press('Mark 2 present');
    expect(sent('POST', /attendance$/).pop()!.body).toEqual({ members: [{ customerId: 900782, present: true }, { customerId: 900787, present: true }] });
    expect(app.see('Started')).toBe(true);
    await app.press('Absent');
    expect(sent('POST', /attendance$/).pop()!.body).toEqual({ members: [{ customerId: 900787, present: false }] });

    await app.press('Close meeting');
    app.expectRoute(R.CLOSE_MEETING);
    await count(app, { '10': '1' });
    expect(app.see('₹70 short')).toBe(true);
    await stuck(app, 'Close meeting');
    await app.type('The branch reads this', 'Gave change');
    await app.press('Close meeting');
    expect(sent('POST', /\/close$/).pop()!.body).toEqual({ denominations: { '10': 1 }, reason: 'Gave change' });
    app.expectRoute(R.CENTER_MEETING);
    expect(app.see('Meeting closed')).toBe(true);
    expect(app.see('₹70 short · Gave change')).toBe(true);
    expect(app.see('Mark 2 present')).toBe(false);
    // Closed: Present / Absent stay, faint; a tap says why and sends nothing (27 Dec 2026).
    const marks = sent('POST', /attendance$/).length;
    await app.press('Absent');
    expect(app.see('The meeting is closed: the attendance cannot change.')).toBe(true);
    expect(sent('POST', /attendance$/)).toHaveLength(marks);
    await app.unmount();
  });

  test('the server says the cash does not match: the reason field shows its message', async () => {
    const app = await launch(R.CENTER_MEETING, { centerId: CENTER });
    await app.press('Mark 2 present');
    await app.press('Close meeting');
    money().meeting.cashToCount = 90; // a new receipt came meanwhile
    await count(app, { '50': '1', '20': '1', '10': '1' });
    expect(app.see('Matches')).toBe(true);
    await app.press('Close meeting');
    expect(app.see('count again, or say why')).toBe(true);
    app.expectRoute(R.CLOSE_MEETING);
    await app.unmount();
  });

  test('another day: no attendance buttons, the date instead', async () => {
    const app = await launch(R.CENTER_MEETING, { centerId: CENTER }, {
      setup: () => Object.assign(money().meeting, { isToday: false, canMark: false, nextMeeting: { date: '2026-12-29', time: '10:00', isToday: false } }),
    });
    expect(app.see('This center meets on 29/12/2026 at 10:00')).toBe(true);
    expect(app.see('Mark 2 present')).toBe(false);
    await app.unmount();
  });
});

test('an answer that comes after the agent left the screen does not move the app (the request\'s callbacks run only while it is in front)', async () => {
  const app = await launch(R.CUSTOMERS, undefined, { stage: 'centered' });
  const release = holdAnswer(/\/mobile\/customers\/\d+$/);
  await app.press('Sunita Devi');
  await app.press('New', { exact: true }); // the agent moves on before the file comes
  app.expectRoute(R.NEW_CUSTOMER);
  await act(() => release());
  app.expectRoute(R.NEW_CUSTOMER); // not her center
  await app.unmount();
});

describe('callbacks skipped after leaving a screen leave nothing stuck', () => {
  test('a customer card does not stay "Opening…"', async () => {
    const app = await launch(R.CUSTOMERS, undefined, { stage: 'centered' });
    const release = holdAnswer(/\/mobile\/customers\/\d+$/);
    await app.press('Sunita Devi');
    expect(app.see('Opening…')).toBe(true);
    await app.press('New', { exact: true });
    await act(() => release());
    await app.back();
    app.expectRoute(R.CUSTOMERS);
    expect(app.see('Opening…')).toBe(false);
    await app.unmount();
  });

  test('the Centers pull-to-refresh spinner stops', async () => {
    const app = await launch(R.CENTERS);
    const spinner = () => app.tree.root.findAllByType(RefreshControl).pop()!;
    const release = holdAnswer(/\/mobile\/centers$/);
    await act(() => spinner().props.onRefresh());
    expect(spinner().props.refreshing).toBe(true);
    await app.press('New center');
    await act(() => release());
    await app.back();
    app.expectRoute(R.CENTERS);
    expect(spinner().props.refreshing).toBe(false);
    await app.unmount();
  });
});
