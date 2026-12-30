/**
 * The 23 December 2026 spec (85 APIs): overdue follow-up (73), repeat loan (75, 76), branch approval before Paid, cash approvals,
 * meeting "Received" and next instalment, the close-meeting "no receipt" note, PAN lock and the OTP e-KYC note.
 */
import ReactTestRenderer from 'react-test-renderer';
import { App, fake, launch, settle } from './helpers/flow';
import { money } from './helpers/fakeMoney';
import { MFI_ROUTES as R } from '../src/common/utils/const';
import { ChipGroup, DenominationGrid } from '../src/common/components';
import { keepPending, loadPending } from '../src/reduxSaga/Config';
import { canCallNow, pendingFollowupKey, pendingPaymentKey } from '../src/reduxSaga/Helper/collect/collectHelper';
import { nextTarget, targetForError } from '../src/reduxSaga/Helper/onboarding/onboardingHelper';

jest.useFakeTimers();

const act = (fn: () => unknown) => ReactTestRenderer.act(async () => { fn(); await settle(); });
const sent = (method: string, path: RegExp) => fake.calls.filter(c => c.method === method && path.test(c.path));
const stuck = (app: App, label: string) => expect(app.press(label)).rejects.toThrow(/disabled/);
/** Picks a chip of the open sheet by its value. */
const chip = (app: App, value: string) =>
  act(() => app.tree.root.findAllByType(ChipGroup).filter(g => g.props.options.some((o: any) => o.value === value)).pop()!.props.onChange(value));

beforeEach(async () => {
  jest.setSystemTime(new Date(2026, 11, 23, 11, 0));
  await keepPending(pendingPaymentKey(fake.USER.id, 8), null);
  await keepPending(pendingFollowupKey(fake.USER.id, 8), null);
});

describe('overdue follow-up (73)', () => {
  test('Record a visit: "Met the customer" needs a note; saved, it shows under Calls and visits', async () => {
    const app = await launch(R.LOAN_ACCOUNT, { loanId: 8 });
    expect(app.see('Calls and visits')).toBe(true);
    await app.press('Record a call or visit');
    await chip(app, 'MET');
    expect(app.see('Write what the customer said, or add a promise')).toBe(true);
    await stuck(app, 'Save');
    await app.type('What did the customer say?', 'Shop was closed for a week');
    await app.press('Save', { exact: true });
    const [call] = sent('POST', /\/loans\/8\/followups$/);
    expect(call.body).toEqual(expect.objectContaining({ kind: 'VISIT', outcome: 'MET', note: 'Shop was closed for a week' }));
    expect(call.body.clientRef).toMatch(/^[a-z0-9-]{8,64}$/);
    expect(app.see('Visit · Met the customer saved')).toBe(true);
    expect(app.see('Shop was closed for a week')).toBe(true);
    await app.unmount();
  });

  test('"No answer" needs no note', async () => {
    const app = await launch(R.LOAN_ACCOUNT, { loanId: 8 });
    await app.press('Record a call or visit');
    await act(() => app.tree.root.findAll(n => n.props.value === 'VISIT' && typeof n.props.onChange === 'function').pop()!.props.onChange('CALL'));
    await chip(app, 'NO_ANSWER');
    await app.press('Save', { exact: true });
    expect(sent('POST', /\/followups$/)[0].body).toEqual(expect.objectContaining({ kind: 'CALL', outcome: 'NO_ANSWER' }));
    await app.unmount();
  });

  test('a promise with the visit becomes the loan’s promise', async () => {
    const app = await launch(R.LOAN_ACCOUNT, { loanId: 8 });
    await app.press('Record a call or visit');
    await chip(app, 'MET');
    await chip(app, 'LOW_INCOME');
    expect(app.see('Choose the day the customer pays')).toBe(true);
    const picker = app.tree.root.findAll(n => n.props.title === 'The customer pays on' && typeof n.props.onChange === 'function').pop()!;
    await act(() => picker.props.onChange('26/12/2026'));
    await app.press('Save', { exact: true });
    expect(sent('POST', /\/followups$/)[0].body.promise).toEqual({ reason: 'LOW_INCOME', date: '2026-12-26' });
    expect(money().loan.promise.status).toBe('OPEN');
    await app.unmount();
  });

  test('the answer is lost: the sheet locks on the entry and sends the same one again; one record is saved', async () => {
    const app = await launch(R.LOAN_ACCOUNT, { loanId: 8 });
    await app.press('Record a call or visit');
    await chip(app, 'NOT_HOME');
    money().loseAnswer = true;
    await app.press('Save', { exact: true });
    expect(app.see('The last entry has no answer yet')).toBe(true);
    await app.press('Send the same entry again');
    const [first, second] = sent('POST', /\/followups$/);
    expect(second.body.clientRef).toBe(first.body.clientRef);
    expect(money().followups.size).toBe(1);
    expect(app.see('This entry was already saved')).toBe(true);
    await app.unmount();
  });

  test('paid in the meantime (409 NOTHING_DUE): the sheet closes with the message and the loan is read again', async () => {
    const app = await launch(R.LOAN_ACCOUNT, { loanId: 8 });
    await app.press('Record a call or visit');
    await chip(app, 'NOT_HOME');
    money().loan.dueNow = 0;
    const reads = sent('GET', /\/loans\/8$/).length;
    await app.press('Save', { exact: true });
    expect(app.see('nothing is due on this loan: no follow-up is needed')).toBe(true);
    expect(sent('GET', /\/loans\/8$/).length).toBeGreaterThan(reads);
    await app.unmount();
  });

  test('a kept entry is sent again even after nothing is due any more: one record, nothing left on the phone', async () => {
    const kept = { clientRef: 'fu-kept-12345678', kind: 'VISIT' as const, outcome: 'NOT_HOME' };
    await keepPending(pendingFollowupKey(fake.USER.id, 8), kept);
    const app = await launch(R.LOAN_ACCOUNT, { loanId: 8 }, { setup: () => { money().loan.canFollowUp = false; } });
    expect(app.see('Record a call or visit')).toBe(false);
    await app.press('Send the last entry again');
    expect(app.see('The last entry has no answer yet')).toBe(true);
    await app.press('Send the same entry again');
    expect(sent('POST', /\/followups$/).map(c => c.body.clientRef)).toEqual([kept.clientRef]);
    expect(await loadPending(pendingFollowupKey(fake.USER.id, 8))).toBeNull();
    await app.unmount();
  });

  test('canFollowUp false: no Record button, the old calls stay', async () => {
    const app = await launch(R.LOAN_ACCOUNT, { loanId: 8 }, {
      setup: () => Object.assign(money().loan, { canFollowUp: false, followupsTotal: 1, followups: [{ id: 1, kind: 'CALL', outcome: 'NO_ANSWER', label: 'Call · No answer', note: null, due: 266, at: '2026-12-23T10:21:39.728Z', by: { id: 20, name: 'Arvind Kumar' }, promise: null }] }),
    });
    expect(app.see('Call · No answer')).toBe(true);
    expect(app.see('Record a call or visit')).toBe(false);
    await app.unmount();
  });

  test('Overdue list: last paid and the last follow-up; Record opens the loan with the sheet', async () => {
    const list = await launch(R.COLLECT, { view: 'overdue' }, { stage: null });
    expect(list.see('Nothing paid yet')).toBe(true);
    await list.press('Record');
    list.expectRoute(R.LOAN_ACCOUNT);
    expect(list.see('What happened?')).toBe(true);
    await list.unmount();
  });

  test('call hours come from the server and follow the phone’s clock', () => {
    const at = (h: number, m = 0) => new Date(2026, 11, 23, h, m);
    const hours = { from: '09:00', to: '18:00' };
    expect([canCallNow(at(8, 59), hours), canCallNow(at(9), hours), canCallNow(at(17, 59), hours), canCallNow(at(18), hours)]).toEqual([false, true, true, false]);
    expect(canCallNow(at(23))).toBe(true); // no hours from the server: the app has none of its own
    expect(canCallNow(at(19), { from: '10:00', to: '20:00' })).toBe(true);
  });
});

describe('repeat loan (75, 76)', () => {
  const repaid = () => {
    const r = fake.seedCustomer('checked', { name: 'Sunita Devi', mobile: '9837212627' });
    r.repaidLoanId = 8;
    money().repeat.loanId = 8;
    Object.assign(money().loan, { canRepeat: true, canCollect: false, canPayOff: false, status: 'CLOSED', closedReason: 'REPAID' });
    return r;
  };

  test('the loan screen offers Repeat loan; the offer shows the rules; Start opens the income for cycle 2', async () => {
    const app = await launch(R.LOAN_ACCOUNT, { loanId: 8 }, { stage: null, setup: repaid });
    await app.press('Repeat loan');
    app.expectRoute(R.REPEAT_LOAN);
    for (const t of ['Up to ₹45,000', 'At most ₹60,000 in 12 months on OTP e-KYC', 'Fully repaid', 'Attendance 75% or more', 'Not marked', 'Onboarding · stays']) expect(app.see(t)).toBe(true);
    await app.press('Start repeat loan');
    expect(sent('POST', /\/loans\/8\/repeat$/).length).toBe(1);
    app.expectRoute(R.INCOME_ASSESSMENT);
    expect(app.see('Cycle 2 · repeat loan')).toBe(true);
    await app.unmount();
  });

  test('blocked: the reason shows and there is no Start button', async () => {
    const app = await launch(R.REPEAT_LOAN, { loanId: 8 }, {
      stage: null,
      setup: () => { repaid(); Object.assign(money().repeat, { canStart: false, blocked: 'the application APP-26-00613 is already open' }); },
    });
    expect(app.see('the application APP-26-00613 is already open')).toBe(true);
    expect(app.see('Start repeat loan')).toBe(false);
    await app.unmount();
  });

  test('a failed rule shows a cross with why', async () => {
    const app = await launch(R.REPEAT_LOAN, { loanId: 8 }, {
      stage: null,
      setup: () => {
        repaid();
        Object.assign(money().repeat, { eligible: false, canStart: false });
        money().repeat.checks[0] = { key: 'repaid', label: 'Fully repaid', ok: false, detail: 'This loan is not repaid' };
      },
    });
    expect(app.see('Not ready for a repeat loan')).toBe(true);
    expect(app.see('This loan is not repaid')).toBe(true);
    await app.unmount();
  });

  test('a repaid customer’s file opens the repeat loan with the repaid loan; credit check’s 409 REPEAT_LOAN does too', async () => {
    const r = repaid();
    const file = fake.fileOf(r);
    expect(file.nextAction.screen).toBe('REPEAT_LOAN');
    expect(nextTarget(file)).toEqual({ route: R.REPEAT_LOAN, params: { loanId: 8 } });
    const error = { status: 409, code: 'REPEAT_LOAN', message: 'the last loan is repaid', screen: 'REPEAT_LOAN', data: { loanAccountId: 3 } };
    expect(targetForError(error, null)).toEqual({ route: R.REPEAT_LOAN, params: { loanId: 3 } });
  });

  test('the credit check refused with 409 REPEAT_LOAN offers "Start a repeat loan"', async () => {
    const app = await launch(R.CREDIT_CHECK, undefined, {
      stage: 'kyc',
      setup: () => fake.api().failNext.set('POST /mobile/customers/1649/credit-check', [409, { error: 'the last loan is repaid — start the next one with Repeat loan', code: 'REPEAT_LOAN', screen: 'REPEAT_LOAN', loanAccountId: 3 }]),
    });
    await app.press('Start a repeat loan');
    app.expectRoute(R.REPEAT_LOAN);
    await app.unmount();
  });
});

describe('branch approval before Paid', () => {
  test('a payment is "received, waiting for the branch": toast, pending line, receipt with its instalment and the branch step', async () => {
    const app = await launch(R.LOAN_ACCOUNT, { loanId: 8 });
    await app.press('Collect payment');
    await act(() => app.tree.root.findAllByType(DenominationGrid).pop()!.props.onChange({ '100': '3', coins: '64' }));
    await app.press('Save ₹364');
    expect(app.see('Payment received · waiting for the branch')).toBe(true);
    expect(app.see('Received · pending')).toBe(true);
    expect(app.see('Waiting: the collection officer checks it')).toBe(true);
    expect(app.see('For installment 2 (20/12/2026)')).toBe(true);
    expect(app.see('₹364 received, waiting for the branch')).toBe(true);
    await app.unmount();
  });

  test('a PENDING instalment is ticked yellow, not "Paid"', async () => {
    const app = await launch(R.LOAN_ACCOUNT, { loanId: 8 }, { setup: () => { money().loan.schedule[0].status = 'PENDING'; } });
    expect(app.see('✓ Pending')).toBe(true);
    await app.unmount();
  });

  test('cash in hand shows what waits for the collection officer and the branch manager', async () => {
    const app = await launch(R.CASH, undefined, { setup: () => { money().cash.approvals = { toCheck: { count: 1, amount: 266 }, toApprove: { count: 0, amount: 0 } }; } });
    expect(app.see('Waiting for the branch')).toBe(true);
    expect(app.see('₹266 · 1 payment')).toBe(true);
    // Cash in hand: the next step is the deposit, and the screen says who takes it at the branch (64 `cashiers`).
    expect(app.see('Who takes the cash')).toBe(true);
    expect(app.see('Branch Manager')).toBe(true);
    expect(app.see('Deposit cash')).toBe(true);
    await app.unmount();
  });

  test('center meeting: a paid member still waiting for the branch says "Branch checks it"; nothing due shows the next instalment', async () => {
    const app = await launch(R.CENTER_MEETING, { centerId: 6 }, {
      setup: () => {
        Object.assign(money().meeting.groups[0].members[0], { status: 'PAID', due: 0, overdue: 0, paidToday: 306, pendingAmount: 40 });
        Object.assign(money().meeting.groups[0].members[1], { nextDueDate: '2027-01-03', nextAmount: 243 });
      },
    });
    expect(app.see('Branch checks it')).toBe(true);
    expect(app.see('Next ₹243 on 03/01/2027')).toBe(true);
    await app.unmount();
  });
});

describe('closing a meeting and the stage screens', () => {
  test('cash counted above the receipts: "has no receipt, so it is on no loan" and a way back', async () => {
    const app = await launch(R.CLOSE_MEETING, { centerId: 6 }, { setup: () => Object.assign(money().meeting, { canClose: true, present: 2 }) });
    await act(() => app.tree.root.findAllByType(DenominationGrid).pop()!.props.onChange({ '100': '1' }));
    expect(app.see('has no receipt, so it is on no loan')).toBe(true);
    expect(app.see('Back to the meeting')).toBe(true);
    await app.unmount();
  });

  test('a closed meeting shows the notes counted', async () => {
    const app = await launch(R.CENTER_MEETING, { centerId: 6 }, {
      setup: () => { money().meeting.closing = { closedAt: '2026-12-23T10:48:54.750Z', closedBy: { id: 20, name: 'Arvind Kumar' }, cashReceipts: 40, cashCounted: 40, reason: null, denominations: { '20': 2 }, late: { count: 0, amount: 0 } }; },
    });
    expect(app.see('₹20 × 2')).toBe(true);
    await app.unmount();
  });

  test('the PAN box follows locked.pan, not the Voter ID lock', async () => {
    const app = await launch(R.OTHER_KYC, undefined, { stage: 'checked' });
    const pan = app.tree.root.findAll(n => n.props.title === 'PAN' && 'locked' in n.props).pop()!;
    const voter = app.tree.root.findAll(n => n.props.title === 'Voter ID (EPIC)' && 'locked' in n.props).pop()!;
    expect([voter.props.locked, pan.props.locked]).toEqual([true, false]);
    await app.unmount();
  });

  test('the OTP e-KYC note shows under the scheme’s amount', async () => {
    const app = await launch(R.LOAN_APPLICATION, undefined, { setup: () => { fake.api().schemes.forEach(s => { s.eligibleNote = 'At most ₹60,000 in 12 months on OTP e-KYC'; }); } });
    expect(app.see('At most ₹60,000 in 12 months on OTP e-KYC')).toBe(true);
    await app.unmount();
  });
});
