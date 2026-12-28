/**
 * The 23 December 2026 review of every screen against the 81-API spec (AGENT_APP_API.md): one test per gap found and fixed.
 */
import ReactTestRenderer from 'react-test-renderer';
import { App, fake, launch, settle } from './helpers/flow';
import { money } from './helpers/fakeMoney';
import { MFI_ROUTES as R } from '../src/utils/const';
import { AppButton, DenominationGrid } from '../src/components';
import { store } from '../src/reduxSaga/Store';
import { centerActions } from '../src/reduxSaga/Slice/center/centerSlice';
import { groupRequests } from '../src/reduxSaga/Slice/group/groupSlice';
import { loanActions, loanRequests } from '../src/reduxSaga/Slice/loan/loanSlice';
import { onboardingRequests } from '../src/reduxSaga/Slice/onboarding/onboardingSlice';
import { keepPending } from '../src/reduxSaga/Config';
import { pendingDepositKey, pendingPaymentKey } from '../src/reduxSaga/Helper/collect/collectHelper';
import { fileProblem } from '../src/reduxSaga/Helper/common/documentHelper';

jest.useFakeTimers();

const ID = 1649;
const act = (fn: () => unknown) => ReactTestRenderer.act(async () => { fn(); await settle(); });
const sent = (method: string, path: RegExp) => fake.calls.filter(c => c.method === method && path.test(c.path));
const stuck = (app: App, label: string) => expect(app.press(label)).rejects.toThrow(/disabled/);

beforeEach(async () => {
  await keepPending(pendingPaymentKey(fake.USER.id, 8), null);
  await keepPending(pendingDepositKey(fake.USER.id), null);
});

describe('onboarding (4 to 16) and the customer file', () => {
  test('a PIN the branch does not serve: the message under the PIN and Save is off', async () => {
    const app = await launch(R.NEW_CUSTOMER, { byHand: true }, { stage: null });
    await app.type('6 digits', '110001');
    expect(app.see('Lucknow Branch does not serve this PIN code')).toBe(true);
    await stuck(app, 'Save & continue');
    await app.unmount();
  });

  test('no credit score says "No score", not a code', async () => {
    const app = await launch(R.CREDIT_CHECK, undefined, { customer: { voterId: 'ABC1235555' } });
    expect(app.see('No score · new to credit')).toBe(true);
    expect(app.see('NH')).toBe(false);
    await app.unmount();
  });

  test('OTHER_KYC shows the server’s nextAction.hint as sent', async () => {
    const app = await launch(R.OTHER_KYC);
    expect(app.see('Still needed: Voter ID number')).toBe(true);
    await app.unmount();
  });

  test('sent back: the hub leads with credit’s reason; a rejected paper offers "Replace the paper", then "Confirm again"', async () => {
    const app = await launch(R.APPLICATION_HUB, undefined, { stage: 'grouped' });
    const r = fake.api().customers.get(ID)!;
    fake.sendBack(r, 'Passbook photo is blurred');
    r.docs.BANK_PASSBOOK = { fileName: 'p.jpg', uploadedAt: '2026-12-20T10:00:00.000Z', status: 'rejected', reason: 'Blurred photo' };
    await act(() => store.dispatch(onboardingRequests.getCustomer(ID)));
    expect(app.see('Sent back by credit')).toBe(true);
    expect(app.see('Passbook photo is blurred')).toBe(true);
    await app.press('See what to fix');
    app.expectRoute(R.APPLICATION_STATUS);
    expect(app.see('Blurred photo')).toBe(true);
    expect(app.see('Confirm again')).toBe(true);
    await app.press('Replace the paper');
    app.expectRoute(R.LOAN_APPLICATION);
    await app.unmount();
  });

  test('Applications tab searches too (q)', async () => {
    const app = await launch(R.CUSTOMERS, { segment: 'applications' }, { stage: 'grouped' });
    await app.type('Name, mobile, Voter ID, CUS- / APP- id', 'APP-26');
    await act(() => jest.advanceTimersByTime(1000));
    expect(sent('GET', /\/mobile\/customers$/).pop()!.query).toContain('q=APP-26');
    expect(sent('GET', /\/mobile\/customers$/).pop()!.query).toContain('segment=applications');
    await app.unmount();
  });
});

describe('center, group and confirmation (26 to 39)', () => {
  test('a frequency refusal from one center does not show on another', async () => {
    const app = await launch(R.CENTERS, undefined, {
      stage: null,
      setup: () => {
        fake.seedCenter({ name: 'Rampur Mahila' });
        fake.seedCenter({ name: 'Deoti Mahila' });
      },
    });
    await app.press('Rampur Mahila');
    await act(() => store.dispatch(centerActions.apiFail({ key: 'assignCenter', error: { status: 409, code: 'FREQUENCY_MISMATCH', message: 'Rampur Mahila meets Monthly' } as any })));
    expect(app.see('Meeting frequency does not match')).toBe(true);
    await app.back();
    await app.press('Deoti Mahila');
    expect(app.see('Meeting frequency does not match')).toBe(false);
    await app.unmount();
  });

  test('a group short of its minimum says how many more, and offers "Onboard a new customer" and Home, also in the Add sheet', async () => {
    const seed = { stage: null, setup: () => { fake.seedGroup(fake.seedCenter({}).id); } };
    const app = await launch(R.GROUP, { groupId: 1 }, seed);
    expect(app.see('4 more members needed')).toBe(true); // the size comes from the group (29), not from the app
    await app.press('Onboard a new customer');
    app.expectRoute(R.NEW_CUSTOMER);
    await app.back();
    app.expectRoute(R.GROUP);
    await app.press('Add members');
    expect(app.see('Not in this list?')).toBe(true);
    await app.unmount();

    const again = await launch(R.GROUP, { groupId: 1 }, seed);
    await again.press('Home', { exact: true });
    again.expectRoute('Home');
    await again.unmount();
  });

  test('after the GRT the main action is the next loan to confirm, not "Refresh"; when all are confirmed it is Home', async () => {
    const app = await launch(R.GROUP, { groupId: 1 }, { stage: 'grouped' });
    expect(app.text()).toMatch(/\d of \d loans to confirm · next: Sunita Devi/);
    expect(app.see('To confirm')).toBe(true);
    await expect(app.press('Refresh')).rejects.toThrow('No pressable');
    await app.press('Continue to confirmation');
    app.expectRoute(R.KFS);
    await app.back();
    // Every member confirmed: her application is with credit.
    for (const r of fake.api().customers.values()) if (r.application) r.application.status = 'Submitted';
    await act(() => store.dispatch(groupRequests.fetchGroup(1)));
    expect(app.see('Every loan is confirmed and with the credit team.')).toBe(true);
    expect(app.see('To confirm')).toBe(false);
    await app.press('Home', { exact: true });
    app.expectRoute('Home');
    await app.unmount();
  });

  test('another officer’s group: no Add members', async () => {
    const app = await launch(R.GROUP, { groupId: 1 }, {
      stage: null,
      setup: () => { fake.seedGroup(fake.seedCenter({ officer: { id: 99, name: 'Arvind Kumar' } }).id); },
    });
    await stuck(app, 'Add members');
    expect(app.see('more members needed')).toBe(false); // not his to change: no way offered
    expect(app.see('Only Arvind Kumar can change this group’s members.') || app.see("Only Arvind Kumar can change this group's members.")).toBe(true); // the grey button says why
    await app.unmount();
  });

  test('a member check with a screen shows its status and the way to fix it', async () => {
    const app = await launch(R.GROUP, { groupId: 1 }, {
      stage: null,
      setup: () => {
        const id = fake.seedCustomer('applied', { name: 'Kamla Devi', mobile: '9812300001' }).id;
        fake.seedGroup(fake.seedCenter().id, [id]);
      },
    });
    await app.press('Kamla Devi');
    expect(app.see('Check')).toBe(true);
    expect(app.see('Open')).toBe(true);
    await app.unmount();
  });

  test('group screens opened from the center, with no customer of the group: no onboarding step strip', async () => {
    const setup = () => {
      const ids = [1, 2, 3, 4].map(i => fake.seedCustomer('applied', { name: `Member ${i}`, mobile: `981230000${i}` }).id);
      fake.seedGroup(fake.seedCenter().id, ids, { leaderId: ids[0], secretaryId: ids[1], noRelativesAttested: true });
    };
    for (const route of [R.GROUP_PLEDGE, R.CGT_SESSION]) {
      const app = await launch(route, { groupId: 1 }, { stage: null, setup });
      expect(app.see('Step 5 of 10')).toBe(false);
      await app.unmount();
    }
  });

  test('24 Dec 2026: a sent-back loan lists what credit asked (decision.fixes) with Fix, and the approval trail says who did what', async () => {
    const app = await launch(R.APPLICATION_STATUS, undefined, { stage: 'grouped' });
    const r = fake.api().customers.get(ID)!;
    fake.sendBack(r, 'Quotation is not readable');
    r.docs.BANK_PASSBOOK = { fileName: 'p.jpg', uploadedAt: '2026-12-20T10:00:00.000Z', status: 'rejected', reason: 'Not readable' };
    await act(() => store.dispatch(onboardingRequests.getCustomer(ID)));
    expect(['Household income', 'To fix', 'Loan application', 'Done', 'Bank Passbook', 'To fix · Not readable'].every(t => app.see(t))).toBe(true);
    expect(app.tree.root.findAll(n => n.type === AppButton && n.props.title === 'Fix')).toHaveLength(2); // nothing to fix on the line that is done
    expect(['Approval trail', 'Customer onboarded', 'Field officer · Pinky Sharma', 'Sent back', 'Credit team · Amit Joshi', 'Credit decision', 'Waiting'].every(t => app.see(t))).toBe(true);
    await ReactTestRenderer.act(async () => { app.tree.root.findAll(n => n.type === AppButton && n.props.title === 'Fix')[0].props.onPress(); await settle(); });
    app.expectRoute(R.INCOME_ASSESSMENT);
    await app.unmount();
  });

  test('24 Dec 2026: the KFS schedule shows the day of every instalment (dueDates), a holiday with both days', async () => {
    const app = await launch(R.KFS, undefined, { stage: 'grouped' });
    await app.press('Repayment schedule');
    expect(app.see('Due on')).toBe(true);
    expect(app.see('06 Jan 27')).toBe(true); // the day it would have been, struck
    expect(app.see('07 Jan 27')).toBe(true); // moved by a holiday
    await app.unmount();
  });

  test('back on the KFS after fixing a blocker elsewhere: it is read again, not left on the loading skeleton', async () => {
    const app = await launch(R.KFS, undefined, { stage: 'grouped' });
    const r = fake.api().customers.get(ID)!;
    r.problems = ['Business Photo is missing'];
    await act(() => store.dispatch(loanRequests.fetchConfirmation()));
    await app.press('Business Photo is missing'); // the blocker opens its screen
    app.expectRoute(R.LOAN_APPLICATION);
    // She adds the paper and saves the application: the stored KFS is dropped (new terms).
    r.problems = [];
    await act(() => store.dispatch(loanActions.confirmationClosed()));
    const before = fake.calls.filter(c => /\/confirmation$/.test(c.path)).length;
    await app.back();
    app.expectRoute(R.KFS);
    expect(fake.calls.filter(c => /\/confirmation$/.test(c.path)).length).toBe(before + 1);
    expect(app.see('Key Fact Statement')).toBe(true);
    expect(app.see('Not ready to confirm yet')).toBe(false);
    await app.unmount();
  });

  test('sent back while something is still open: credit’s reason above the blockers', async () => {
    const app = await launch(R.KFS, undefined, { stage: 'grouped' });
    const r = fake.api().customers.get(ID)!;
    fake.sendBack(r, 'Quotation is not readable');
    fake.api().groups.get(r.groupId!)!.status = 'Forming'; // the GRT blocks again
    await act(() => store.dispatch(loanRequests.fetchConfirmation()));
    expect(app.see('Not ready to confirm yet')).toBe(true);
    expect(app.see('Quotation is not readable')).toBe(true);
    await app.unmount();
  });

  test('confirmed in Hindi, opened again in English: still "Loan confirmed" (the hash differs only by language)', async () => {
    const app = await launch(R.KFS, undefined, { stage: 'grouped' });
    const r = fake.api().customers.get(ID)!;
    r.confirmedAt = '2026-12-20T13:41:16.170Z';
    r.confirmedSha = 'sha-30000-12-hi'; // accepted in Hindi; the screen reads 36 in English
    r.application = { ...r.application!, status: 'Submitted' };
    await act(() => store.dispatch(loanRequests.fetchConfirmation('en')));
    expect(app.see('Loan confirmed')).toBe(true);
    expect(app.see('Next: Consents')).toBe(false);
    await app.unmount();
  });

  test('a decline refused (409 STATE_CHANGED) reads 36 again', async () => {
    const app = await launch(R.KFS, undefined, {
      stage: 'grouped',
      setup: () => fake.api().failNext.set(`POST /mobile/customers/${ID}/confirmation/decline`, [409, { error: 'Someone changed it just now', code: 'STATE_CHANGED' }]),
    });
    const reads = sent('GET', /\/confirmation$/).length;
    await act(() => store.dispatch(loanRequests.declineLoan({ reason: 'CHANGED_MIND' })));
    expect(sent('GET', /\/confirmation$/).length).toBe(reads + 1);
    await app.unmount();
  });
});

describe('collection and cash (40 to 72)', () => {
  test('nothing more may be taken and nothing blocks it: "The next instalment is already paid"', async () => {
    const app = await launch(R.LOAN_ACCOUNT, { loanId: 8 }, { setup: () => Object.assign(money().loan, { canCollect: false, most: 0, blocked: null }) });
    expect(app.see('The next instalment is already paid')).toBe(true);
    expect(app.see('Collect payment')).toBe(false);
    await app.unmount();
  });

  test('a payment refused with 403: the server’s message shows, the body is kept to check', async () => {
    const app = await launch(R.LOAN_ACCOUNT, { loanId: 8 }, {
      setup: () => fake.api().failNext.set('POST /mobile/loans/8/payments', [403, { error: 'This customer now belongs to another agent', code: 'NOT_LEAD_OWNER' }]),
    });
    await app.press('Collect payment');
    await act(() => app.tree.root.findAllByType(DenominationGrid).pop()!.props.onChange({ '100': '3', coins: '64' }));
    await app.press('Save ₹364');
    expect(app.see('This customer now belongs to another agent')).toBe(true);
    expect(app.see('Check the last payment')).toBe(true);
    await app.unmount();
  });

  test('attendance refused with 403 NOT_CENTER_OFFICER reads the meeting again', async () => {
    const app = await launch(R.CENTER_MEETING, { centerId: 6 }, {
      setup: () => fake.api().failNext.set('POST /mobile/meetings/6/attendance', [403, { error: 'Only the center’s officer marks attendance', code: 'NOT_CENTER_OFFICER' }]),
    });
    const reads = sent('GET', /\/meetings\/6$/).length;
    await app.press('Mark 2 present');
    expect(app.see('Only the center’s officer marks attendance')).toBe(true);
    expect(sent('GET', /\/meetings\/6$/).length).toBe(reads + 1);
    await app.unmount();
  });

  test('close refused for the notes (400 VALIDATION): the message shows under the count', async () => {
    const app = await launch(R.CLOSE_MEETING, { centerId: 6 }, {
      setup: () => {
        Object.assign(money().meeting, { canClose: true, present: 2 });
        fake.api().failNext.set('POST /mobile/meetings/6/close', [400, { error: 'A 2000 note is not counted', code: 'VALIDATION', fields: { denominations: 'A 2000 note is not counted' } }]);
      },
    });
    await act(() => app.tree.root.findAllByType(DenominationGrid).pop()!.props.onChange({ '50': '1', '20': '1', '10': '1' }));
    await app.press('Close meeting', { exact: true });
    expect(app.tree.root.findAll(n => n.props.tone === 'danger' && n.props.children === 'A 2000 note is not counted').length).toBe(1);
    await app.unmount();
  });

  test('"Check the last deposit" answered CLIENT_REF_USED: the message, the form does not open again', async () => {
    const app = await launch(R.CASH, undefined, { setup: () => fake.api().failNext.set('POST /mobile/deposits', 'network') });
    await app.press('Deposit cash');
    await act(() => app.tree.root.findAllByType(DenominationGrid).pop()!.props.onChange({ '100': '1' }));
    await app.press('Bank', { exact: true });
    await app.type('3 to 40 letters or digits', 'SBI-1');
    await app.press('Photo of the slip');
    await app.press('Take a photo');
    await app.press('Deposit ₹100');
    fake.api().failNext.set('POST /mobile/deposits', [409, { error: 'This id was used for another deposit', code: 'CLIENT_REF_USED' }]);
    await app.press('Check the last deposit');
    expect(app.see('This id was used for another deposit')).toBe(true);
    expect(app.see('₹100 · Matches')).toBe(false);
    await app.unmount();
  });

  test('a first loan with LoanSetu still shows what other lenders report (40)', async () => {
    const app = await launch(R.APPLICATION_HUB, undefined, {
      setup: () => { money().loans.otherLenders = { lenders: 1, outstanding: 14000, instalmentPerMonth: 1250, overdue: 0, checkedAt: '2026-12-20T12:04:48.206Z' }; },
    });
    expect(app.see('Other lenders: 1 · ₹14,000 left')).toBe(true);
    expect(app.see('0 running')).toBe(false); // no LoanSetu loan: no count over an empty list
    await app.unmount();
  });
});

describe('documents (15): a PDF where the document takes one', () => {
  test('"Choose a PDF" uploads the file as application/pdf; a photo-only document has no PDF row', async () => {
    const app = await launch(R.OTHER_KYC, undefined, {
      setup: () => { fake.api().extraDocs.push(fake.doc('BUSINESS_PHOTO', 'Business Photo', { formats: ['JPEG', 'PNG'], required: false })); },
    });
    await app.press('Upload'); // the last one: Business Photo, photos only
    expect(app.see('Choose from gallery')).toBe(true);
    expect(app.see('Choose a PDF')).toBe(false);
    await app.back();
    await app.unmount();

    const pdf = await launch(R.OTHER_KYC);
    const append = jest.spyOn(FormData.prototype, 'append'); // the test FormData turns the file into a string
    await pdf.press('Upload'); // Voter ID · back: JPEG, PNG or PDF
    await pdf.press('Choose a PDF');
    expect(sent('POST', /documents\/voterBack$/).length).toBe(1);
    const file = append.mock.calls.find(([key]) => key === 'file')?.[1];
    append.mockRestore();
    expect(file).toEqual(expect.objectContaining({ uri: 'file:///mock/passbook.pdf', type: 'application/pdf', name: 'passbook.pdf' }));
    expect(pdf.see('Voter ID · back uploaded')).toBe(true);
    await pdf.unmount();
  });
});

test('a file of the wrong type or too large says to choose another file (also a PDF)', () => {
  const passbook = { type: 'BANK_PASSBOOK', name: 'Bank Passbook', status: 'missing', required: true, formats: ['JPEG', 'PNG', 'PDF'], maxSizeMb: 5 } as any;
  expect(fileProblem({ type: 'application/pdf', fileSize: 6 * 1024 * 1024 }, passbook)).toBe('Bank Passbook can be up to 5 MB. Choose another file.');
  expect(fileProblem({ type: 'image/gif' }, passbook)).toBe('Bank Passbook must be JPEG, PNG or PDF. Choose another file.');
  expect(fileProblem({ type: 'application/pdf', fileSize: 120000 }, passbook)).toBeNull();
});
