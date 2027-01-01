import { App, fake, launch } from './helpers/flow';
import { attentionInfo, may, noteText, taskInfo, taskParams } from '../src/reduxSaga/Helper/branch/branchHelper';
import { setBranchTransport } from '../src/reduxSaga/Request/branch';
import { authActions } from '../src/reduxSaga/Slice/auth/authSlice';
import { branchActions, branchRequests } from '../src/reduxSaga/Slice/branch/branchSlice';
import { store } from '../src/reduxSaga/Store';
import { ApiRequestConfig } from '../src/reduxSaga/TypeRequest/common/apiTypes';
import { Task } from '../src/reduxSaga/TypeRequest/branch';
import { STAFF_APP, staffRoute } from '../src/staff/nav';
import { STAFF_BY_KEY } from '../src/staff/routes';
import { SAMPLE_STAFF, sampleAnswer, sampleStaff, sampleUser } from './helpers/branchAnswers';
import { money } from './helpers/fakeMoney';

jest.useFakeTimers();

type Call = { method: string; url: string; body?: unknown; params?: unknown };
/** The branch APIs answer from the document's samples as `code`; every call is written down, and one may be refused. */
const refuse = new Map<string, { status: number; code: string; message: string; fields?: Record<string, string> }>();
let calls: Call[] = [];
const serveAs = (code: string) => {
  const answer = sampleAnswer(code);
  setBranchTransport((async (config: ApiRequestConfig) => {
    const method = config.method ?? 'GET';
    calls.push({ method, url: config.url, body: config.body, params: config.params });
    const no = refuse.get(`${method} ${config.url}`);
    if (no) throw no;
    return answer(config);
  }) as never);
};
/** Opens a staff screen as a sample person, with the menu (94) read like after a login. */
const open = async (code: string, key: string, params?: object) => {
  serveAs(code);
  const app = await launch(key === STAFF_APP ? STAFF_APP : staffRoute(key), params, {
    session: false,
    // A real person has a token: the agent's own tabs (customers, centers) ask the server.
    savedToken: true,
    setup: () => {
      store.dispatch(authActions.loggedIn(sampleUser(sampleStaff(code)!) as never));
      store.dispatch(branchRequests.fetchMenu());
    },
  });
  return app;
};
const sent = (method: string, url: string) => calls.filter(c => c.method === method && c.url === url);

beforeEach(() => {
  calls = [];
  refuse.clear();
});
afterEach(() => setBranchTransport(null));

/** What a screen needs to open on its own. */
const PARAMS: Record<string, object> = {
  loan: { id: 8 }, grt: { groupId: 16 }, grtHold: { groupId: 17 }, payout: { id: 132 }, collection: { groupId: 7 }, deposit: { id: 169 }, staffKyc: { id: 24 },
  members: { centerId: 7 }, person: { id: 19 }, lead: { id: 71 }, list: { key: 'documentTypes', label: 'Document master' },
};

describe('branch helper: the words of the codes', () => {
  const task = (type: string, more: Partial<Task> = {}) => ({ type, id: 5, title: 'x', amount: null, count: null, place: null, by: null, at: '2026-12-30T06:00:00Z', note: null, late: false, ...more });

  test('each task type has its name, its button and its screen', () => {
    expect(taskInfo(task('LOAN'))).toMatchObject({ name: 'Loan approval', verb: 'Review', screen: 'loan' });
    expect(taskInfo(task('GRT'))).toMatchObject({ verb: 'Schedule', screen: 'grt' });
    expect(taskInfo(task('GRT', { note: { code: 'SCHEDULED' } }))).toMatchObject({ verb: 'Start GRT' });
    expect(taskInfo(task('PREPARE', { ready: false }))).toMatchObject({ verb: 'View' });
    expect(taskInfo(task('PAYOUT_FAILED'))).toMatchObject({ verb: 'Resolve', screen: 'payout' });
    expect(taskInfo(task('STAFF_KYC', { note: { code: 'UPLOAD' } }))).toMatchObject({ verb: 'Upload' });
  });

  test('a type the app does not know is listed, without a screen', () => {
    expect(taskInfo(task('NEW_KIND'))).toMatchObject({ name: 'NEW_KIND', screen: null });
  });

  test('a group task opens with the group id, the others with their own id', () => {
    expect(taskParams(task('GRT'))).toEqual({ groupId: 5 });
    expect(taskParams(task('APPROVE'))).toEqual({ groupId: 5 });
    expect(taskParams(task('LOAN'))).toEqual({ id: 5 });
  });

  test('the note under a task', () => {
    expect(noteText({ code: 'DOCUMENTS', count: 7 })).toBe('7 documents to check first');
    expect(noteText({ code: 'CASHIER' })).toBe('Handed to the branch cashier');
    expect(noteText({ code: 'BANK', reference: 'SLIP1' })).toBe('Paid into the bank, SLIP1');
    expect(noteText(null)).toBeNull();
  });

  test('Needs attention: the document\'s words, and an unknown code is left out', () => {
    expect(attentionInfo({ code: 'CASH_OLD', amount: 758, name: 'Pinky Sharma', personId: 19 })).toMatchObject({ title: '₹758 cash not deposited', open: ['person', { id: 19 }] });
    expect(attentionInfo({ code: 'MISSED', count: 3 })).toMatchObject({ title: '3 customers missed today', open: ['members', { missed: true }] });
    expect(attentionInfo({ code: 'KYC', count: 116, old: 2, text: 'Consent OTP next' })).toMatchObject({ title: '116 KYC pending', open: ['files', { step: 'KYC' }] });
    expect(attentionInfo({ code: 'FILES_OLD', count: 19, step: 'PAPERS' })).toMatchObject({ title: '19 loan files not moving', open: ['files', { step: 'PAPERS' }] });
    expect(attentionInfo({ code: 'PROMISES', count: 1 })).toMatchObject({ title: '1 promise not kept' });
    expect(attentionInfo({ code: 'SOMETHING_NEW' })).toBeNull();
  });

  test('a permission is module:action, with * for all', () => {
    expect(may({ permissions: ['leads:read', 'sanctions:*'] }, 'sanctions:write')).toBe(true);
    expect(may({ permissions: ['leads:read'] }, 'leads:write')).toBe(false);
    expect(may({ permissions: ['*:*'] }, 'audit:read')).toBe(true);
    expect(may(null, 'leads:read')).toBe(false);
  });
});

describe('staff: the menu (94) decides Home, the bottom bar and the Menu', () => {
  test.each([
    ['EMP0006', 'Home, Approvals, Collections, Customers, Menu'],
    ['EMP0008', 'Home, Approvals, Customers, Files, Menu'],
    ['EMP0010', 'Home, Approvals, Payouts, Collections, Menu'],
    ['EMP0011', 'Home, Approvals, Collections, Customers, Menu'],
    ['EMP0012', 'Home, Approvals, Files, Centers, Menu'],
    ['EMP0013', 'Home, Leads, Customers, Files, Menu'],
    ['EMP0015', 'Home, Leads, Customers, Menu'],
  ])('%s has %s', async (code, bar) => {
    const app = await open(code, STAFF_APP);
    app.expectRoute('StaffTab:home');
    for (const label of bar.split(', ').slice(1)) await app.press(label, { exact: true });
    app.expectRoute('StaffTab:more');
    await app.unmount();
  });

  test('a line this app has no screen for stays in the Menu with "Update the app"', async () => {
    serveAs('EMP0015');
    const answer = sampleAnswer('EMP0015');
    setBranchTransport((async (config: ApiRequestConfig) => {
      const menu = await answer<any>(config);
      if (config.url === '/mobile/menu') menu.groups[0].items.push({ key: 'somethingNew', label: 'Something new', about: 'From a newer server', icon: 'zap', waiting: null });
      return menu;
    }) as never);
    const app = await launch(staffRoute('more'), undefined, { session: false, setup: () => { store.dispatch(authActions.loggedIn(sampleUser(sampleStaff('EMP0015')!) as never)); store.dispatch(branchRequests.fetchMenu()); } });
    expect(app.see('Something new')).toBe(true);
    expect(app.see('Update the app to open this')).toBe(true);
    await app.unmount();
  });

  test('a login whose menu says BRANCH opens the staff Home, FIELD the agent\'s', async () => {
    const logIn = async (app: App) => {
      await app.type('Staff ID, for example EMP0019', fake.AGENT.staffId);
      await app.type('Password', fake.AGENT.password);
      await app.press('Log in');
    };
    let app = await launch('Login');
    await logIn(app);
    app.expectRoute('Home'); // a server without the menu: the agent's Home, as before
    await app.unmount();

    app = await launch('Login', undefined, { setup: () => { fake.api().menu = { home: 'FIELD', tabs: [], groups: [], buttons: ['newCustomer', 'newCenter'], permissions: [] }; } });
    await logIn(app);
    app.expectRoute('Home');
    await app.unmount();

    app = await launch('Login', undefined, { setup: () => { fake.api().menu = { home: 'BRANCH', tabs: [], groups: [], buttons: [], permissions: [] }; } });
    await logIn(app);
    app.expectRoute('StaffTab:home');
    await app.unmount();
  });
});

describe('staff: every screen opens for every role', () => {
  test.each(SAMPLE_STAFF.map(s => [s.code, s.role, 0]))('%s (%s)', async code => {
    for (const key of Object.keys(STAFF_BY_KEY)) {
      const app = await open(code as string, key, PARAMS[key]);
      app.expectRoute(staffRoute(key));
      await app.unmount();
    }
  });
});

describe('staff: Home (100)', () => {
  test('a part that is null is left out: the Telecaller has leads, no money and no approvals', async () => {
    const app = await open('EMP0015', 'home');
    expect(app.see('Leads to call')).toBe(true);
    expect(app.see('Today’s collection')).toBe(false);
    expect(app.see('Pending approvals')).toBe(false);
    expect(app.see('Day closing')).toBe(false);
    await app.unmount();
  });

  test('the Branch Manager has approvals, attention, money, day closing and the month', async () => {
    const app = await open('EMP0006', 'home');
    ['Pending approvals', 'Needs attention', '₹758 cash not deposited', 'Today’s collection', 'Day closing', 'This month'].forEach(t => expect(app.see(t)).toBe(true));
    expect(app.see('Leads to call')).toBe(false);
    await app.unmount();
  });
});

describe('staff: the buttons are the server\'s', () => {
  test('a loan with a failed check cannot be approved; a rejection needs the reason and the customer\'s reason code', async () => {
    const app = await open('EMP0008', 'loan', { id: 8 });
    expect(app.see('Cannot be approved yet. Still open: Required documents accepted')).toBe(true);
    await expect(app.press('Approve')).rejects.toThrow('disabled');
    await app.press('Reject this loan');
    await expect(app.press('Reject', { exact: true })).rejects.toThrow('disabled');
    await app.unmount();
  });

  test('who may only check documents (Compliance) has no Approve and no Send back', async () => {
    const app = await open('EMP0012', 'loan', { id: 8 });
    expect(app.see('Approve')).toBe(false);
    expect(app.see('Send back')).toBe(false);
    await app.unmount();
  });

  test('a loan whose checks passed is approved with the amount and months of the sheet (105)', async () => {
    const app = await open('EMP0008', 'loan', { id: 47 });
    await app.press('Approve');
    await app.press('Approve ₹20,000');
    expect(sent('POST', '/mobile/branch/loans/47/approve')[0].body).toEqual({ amount: 20000, tenureMonths: 24, conditions: [] });
    await app.unmount();
  });

  test('Operations asks for a payout (113) and cannot approve its own request', async () => {
    let app = await open('EMP0010', 'payout', { id: 132 });
    await app.press('Request the payout');
    expect(sent('POST', '/mobile/branch/payouts/132/request')).toHaveLength(1);
    await app.unmount();

    app = await open('EMP0010', 'payout', { id: 128 });
    expect(app.see('You asked for this payout, so someone else must approve it.')).toBe(true);
    expect(app.see('Pay ₹')).toBe(false);
    await app.unmount();
  });

  test('the Branch Manager approves a payout only after one more question, and it is sent once (114)', async () => {
    const app = await open('EMP0006', 'payout', { id: 128 });
    await app.press('Pay ₹14,823');
    expect(sent('POST', '/mobile/branch/payout-requests/56/approve')).toHaveLength(0);
    await app.press('Yes, pay');
    expect(sent('POST', '/mobile/branch/payout-requests/56/approve')).toHaveLength(1);
    await app.unmount();
  });

  test('a collection is not checked while the agent\'s cash is short; the ids go as they came (124)', async () => {
    let app = await open('EMP0011', 'collection', { groupId: 7 });
    expect(app.see('Pinky Sharma has to deposit ₹633 first')).toBe(true);
    await expect(app.press('Mark as checked')).rejects.toThrow('disabled');
    await app.unmount();

    app = await open('EMP0006', 'collection', { groupId: 13 });
    await app.press('Approve ₹433');
    expect(sent('POST', '/mobile/branch/collections/week')[0].body).toEqual({ groupId: 13, step: 'APPROVE', receiptIds: [405] });
    await app.unmount();
  });

  test('a deposit is verified with ok:true, and rejected only with a note (127)', async () => {
    const app = await open('EMP0011', 'deposit', { id: 169 });
    await app.press('Reject', { exact: true });
    await expect(app.press('Reject the deposit', { exact: true })).rejects.toThrow();
    await app.unmount();
    const again = await open('EMP0011', 'deposit', { id: 169 });
    await again.press('Verify ₹1,133');
    expect(sent('POST', '/mobile/branch/deposits/169/check')[0].body).toEqual({ ok: true });
    await again.unmount();
  });

  test('a reminder that was sent today already (409 ALREADY_REMINDED) reads as reminded, not as an error', async () => {
    refuse.set('POST /mobile/branch/files/10/remind', { status: 409, code: 'ALREADY_REMINDED', message: 'the agent was reminded of this file today already' });
    const app = await open('EMP0006', 'files', { step: 'KYC' });
    await app.press('Remind');
    expect(app.see('Reminded')).toBe(true);
    await app.unmount();
  });

  test('403 FORBIDDEN on an open screen: the menu is read again and the person is back on Home with the reason', async () => {
    refuse.set('GET /mobile/branch/cash', { status: 403, code: 'FORBIDDEN', message: 'forbidden' });
    const app = await open('EMP0011', 'branchCash');
    expect(sent('GET', '/mobile/menu').length).toBeGreaterThan(1);
    app.expectRoute('StaffTab:home');
    expect(app.see('This is no longer part of your work')).toBe(true);
    await app.unmount();
  });

  test('a condition of credit: the photo opens, and who may accept it writes a note (120)', async () => {
    const answer = sampleAnswer('EMP0010');
    setBranchTransport((async (config: ApiRequestConfig) => {
      calls.push({ method: config.method ?? 'GET', url: config.url, body: config.body, params: config.params });
      const file = await answer<any>(config);
      if (config.url !== '/mobile/branch/payouts/132' || config.method) return file;
      return { ...file, can: { accept: true }, papers: { ...file.papers, items: [...file.papers.items, { key: 'condition:1', label: 'Photo of the cattle shed', owner: 'officer', status: 'todo', detail: null, action: 'CONDITION', conditionId: 1, evidence: { documentId: 65, name: 'photo.png' } }] } };
    }) as never);
    const app = await launch(staffRoute('payout'), { id: 132 }, { session: false, savedToken: true, setup: () => { store.dispatch(authActions.loggedIn(sampleUser(sampleStaff('EMP0010')!) as never)); store.dispatch(branchRequests.fetchMenu()); } });
    expect(app.see('Open the photo')).toBe(true);
    await app.press('Condition is met');
    await app.type('What you checked', 'Photo checked in the app');
    await app.press('Save', { exact: true });
    expect(sent('POST', '/mobile/branch/payouts/132/conditions/1/accept')[0].body).toEqual({ note: 'Photo checked in the app', evidenceDocumentId: 65 });
    await app.unmount();
  });

  test('Autopay debits go to the bank one after the other, each with the amount shown (129)', async () => {
    const app = await open('EMP0010', 'autopayToday');
    await app.press('Send ');
    const posts = calls.filter(c => c.method === 'POST' && /^\/mobile\/branch\/autopay\/\d+$/.test(c.url));
    expect(posts.length).toBeGreaterThan(1);
    posts.forEach(p => expect((p.body as { amount: number }).amount).toBeGreaterThan(0));
    await app.unmount();
  });
});

/** Opens one screen as `code`, with the answer of `url` changed the way a test needs it. */
const openWith = async (code: string, key: string, params: object | undefined, url: string, change: (answer: any) => any) => {
  const answer = sampleAnswer(code);
  setBranchTransport((async (config: ApiRequestConfig) => {
    const method = config.method ?? 'GET';
    calls.push({ method, url: config.url, body: config.body, params: config.params });
    const no = refuse.get(`${method} ${config.url}`);
    if (no) throw no;
    const got = await answer<any>(config);
    return config.url === url && method === 'GET' ? change(got) : got;
  }) as never);
  return launch(staffRoute(key), params, { session: false, savedToken: true, setup: () => { store.dispatch(authActions.loggedIn(sampleUser(sampleStaff(code)!) as never)); store.dispatch(branchRequests.fetchMenu()); } });
};

const PAID = { id: 56, attemptNo: 1, status: 'Success', netAmount: 14823, bank: 'State Bank of India', account: '3456', utr: 'MOCK641219252712', problem: null };

describe('staff: the registers and the money to settle (154 to 169)', () => {
  test('the new task types have their words: a payout that differs is settled, then confirmed by another person', () => {
    const task = (type: string, code?: string) => ({ type, id: 5, title: 'x', amount: null, count: null, place: null, by: null, at: '2026-12-30T06:00:00Z', late: false, note: code ? { code } : null });
    expect(taskInfo(task('PAYOUT_CHECK', 'DIFFERS'))).toMatchObject({ verb: 'Settle', screen: 'payout' });
    expect(taskInfo(task('PAYOUT_CHECK', 'PROPOSED')).verb).toBe('Confirm');
    expect(taskInfo(task('AUTOPAY_CHECK', 'HELD'))).toMatchObject({ verb: 'Settle', screen: 'autopayToday' });
    expect(noteText({ code: 'REFUSED', text: 'The account name is different' })).toBe('Sent back: The account name is different');
  });

  test('a setup line of the menu (list: true) opens the one list screen with its key (169), whatever the key is', async () => {
    const app = await openWith('EMP0006', 'more', undefined, '/mobile/menu', menu => ({ ...menu, groups: [...menu.groups, { name: 'Setup', items: [{ key: 'holidays', label: 'Holidays', about: 'Days the branch is closed', icon: 'calendar', waiting: null, list: true }] }] }));
    expect(app.see('Update the app to open this')).toBe(false);
    await app.press('Holidays');
    app.expectRoute(staffRoute('list'));
    expect(sent('GET', '/mobile/branch/lists/holidays').length).toBeGreaterThan(0);
    await app.unmount();
  });

  test('a payout that differs from the bank is settled from the statement (158); nothing goes while the figures of the statement are missing', async () => {
    const app = await openWith('EMP0010', 'payout', { id: 132 }, '/mobile/branch/payouts/132', file => ({ ...file, can: { settle: true }, payout: PAID, status: { ...file.status, state: 'CHECKING' } }));
    await app.press('Settle from the statement');
    await app.type('UTR', 'WRONG12345');
    await app.type('Amount', '14823');
    // No value date and no "how you know" yet: nothing can be sent.
    await expect(app.press('Save', { exact: true })).rejects.toThrow('disabled');
    expect(sent('POST', '/mobile/branch/payout-requests/56/settlement')).toHaveLength(0);
    await app.unmount();
  });

  test('the second person confirms a settlement with its id, after one more question (159)', async () => {
    const settlement = { settlementId: 5, status: 'Proposed', outcome: 'PAID', reference: 'MOCK641219252712', amount: 14823, valueDate: '2026-12-30', reason: 'Seen on the statement', proposedBy: { id: 10, name: 'Manoj Pandey' }, proposedAt: '2026-12-30T15:28:32Z', confirmedBy: null, confirmedAt: null };
    const app = await openWith('EMP0006', 'payout', { id: 132 }, '/mobile/branch/payouts/132', file => ({ ...file, can: { confirm: true }, payout: { ...PAID, settlement } }));
    expect(app.see('Seen on the statement')).toBe(true);
    await app.press('Confirm the settlement');
    expect(sent('POST', '/mobile/branch/payout-requests/56/settlement/confirm')).toHaveLength(0);
    await app.press('Yes, confirm');
    expect(sent('POST', '/mobile/branch/payout-requests/56/settlement/confirm')[0].body).toEqual({ settlementId: 5 });
    await app.unmount();
  });

  test('credit waives a condition only with a reason of 10 letters (157)', async () => {
    const app = await openWith('EMP0008', 'payout', { id: 132 }, '/mobile/branch/payouts/132', file => ({ ...file, can: { waive: true }, papers: { ...file.papers, items: [...file.papers.items, { key: 'condition:7', label: 'Take the house photo again', owner: 'officer', status: 'todo', detail: null, action: 'CONDITION', conditionId: 7 }] } }));
    await app.press('Waive', { exact: true });
    await app.type('Why', 'too short');
    await expect(app.press('Waive', { exact: true })).rejects.toThrow('disabled');
    expect(sent('POST', '/mobile/branch/payouts/132/conditions/7/waive')).toHaveLength(0);
    await app.type('Why', 'The old photo is clear enough');
    await app.press('Waive', { exact: true });
    expect(sent('POST', '/mobile/branch/payouts/132/conditions/7/waive')[0].body).toEqual({ reason: 'The old photo is clear enough' });
    await app.unmount();
  });

  test('an Autopay debit without a clear answer is settled from the statement: "it did not come" needs the note (161)', async () => {
    const app = await openWith('EMP0011', 'autopayToday', undefined, '/mobile/branch/autopay', autopay => ({ ...autopay, toSettle: [{ id: 112, loanId: 29, name: 'Hema Rawat', status: 'SENT', amount: 500, reason: null, sentAt: '2026-12-30T06:14:22Z', sentById: 10 }] }));
    await app.press('Settle', { exact: true });
    await app.press('It did not come');
    await app.type('How you checked it', 'Not on the statement of today');
    await app.press('Save', { exact: true });
    expect(sent('POST', '/mobile/branch/autopay/debits/112/settle')[0].body).toEqual({ outcome: 'NOT_TAKEN', note: 'Not on the statement of today' });
    await app.unmount();
  });

  test('a leave cover is ended only where the server says so, after a question (168)', async () => {
    const app = await open('EMP0006', 'leaveCover');
    expect(app.see('Amit Joshi for Rajesh Tiwari')).toBe(true);
    await app.press('End it', { exact: true });
    expect(sent('POST', '/mobile/branch/leave-covers/1/cancel')).toHaveLength(0);
    await app.press('End it', { exact: true });
    expect(sent('POST', '/mobile/branch/leave-covers/1/cancel')).toHaveLength(1);
    await app.unmount();
  });

  test('applications ask the server by status (154); credit and groups by theirs (155, 156)', async () => {
    let app = await open('EMP0012', 'applications');
    expect(app.see('127 in all')).toBe(true);
    await app.press('Sent back');
    expect(calls.some(c => c.url === '/mobile/branch/applications' && (c.params as any)?.status === 'sentBack')).toBe(true);
    await app.unmount();
    app = await open('EMP0013', 'credit');
    await app.press('Rejected', { exact: true });
    expect(calls.some(c => c.url === '/mobile/branch/credit' && (c.params as any)?.status === 'rejected')).toBe(true);
    await app.unmount();
  });
});

describe('staff: leads (146 to 152)', () => {
  test('a call is written down with its outcome and the next call; the stage is the server\'s', async () => {
    const app = await open('EMP0015', 'lead', { id: 73 });
    await app.press('Record call or visit');
    await app.press('Interested');
    await app.press('Tomorrow');
    await app.press('Save', { exact: true });
    const body = sent('POST', '/mobile/business-leads/73/log')[0].body as { kind: string; outcome: string; nextCallAt: string };
    expect(body).toMatchObject({ kind: 'CALL', outcome: 'Interested' });
    expect(new Date(body.nextCallAt).getTime()).toBeGreaterThan(Date.now());
    expect(app.see('Interested')).toBe(true);
    await app.unmount();
  });

  test('a lead is given to an agent of the list the server sent (151)', async () => {
    const app = await open('EMP0013', 'lead', { id: 71 });
    await app.press('Give to an agent');
    await app.press('Rohit Verma');
    expect(sent('POST', '/mobile/business-leads/71/give')[0].body).toEqual({ agentId: 31 });
    await app.unmount();
  });
});

describe('the agent\'s side (section 10)', () => {
  test('a line of the menu that is the branch\'s stands in More and opens its screen', async () => {
    serveAs('EMP0015');
    const app = await launch('MainApp', undefined, { setup: () => { fake.api().menu = { home: 'FIELD', tabs: [], groups: [{ name: 'Business', items: [{ key: 'leads', label: 'Business leads', about: 'People who want a loan', icon: 'users', waiting: 2 }, { key: 'somethingNew', label: 'Something new', about: null, icon: null, waiting: null }] }], buttons: ['newCustomer'], permissions: ['leads:read'] }; store.dispatch(branchActions.kept({ name: 'menu', value: fake.api().menu })); } });
    await app.press('More');
    expect(app.see('Update the app to open this')).toBe(true);
    await app.press('Business leads');
    app.expectRoute(staffRoute('leads'));
    await app.unmount();
  });

  test('a lead given to the agent has "Start the KYC", which opens New customer', async () => {
    const answer = sampleAnswer('EMP0013');
    setBranchTransport((async (config: ApiRequestConfig) => {
      const lead = await answer<any>(config);
      return config.url === '/mobile/business-leads/71' ? { ...lead, stage: 'GIVEN', agent: { id: 19, name: 'Pinky Sharma' } } : lead;
    }) as never);
    const app = await launch(staffRoute('lead'), { id: 71 }, { setup: () => store.dispatch(branchActions.kept({ name: 'menu', value: { home: 'FIELD', tabs: [], groups: [], buttons: ['newCustomer'], permissions: ['leads:read'] } })) });
    await app.press('Start the KYC');
    app.expectRoute('MfiNewCustomer');
    await app.unmount();
  });

  test('the branch reverses the last receipt of a loan with a reason (162); who took the money has no such button', async () => {
    const receipt = { id: 427, receiptNo: 'RCT-00000427', amount: 433, mode: 'UPI', reference: '798311171833', paidBy: 'SELF', principal: 345.43, interest: 87.57, collectedAt: '2026-12-30T06:07:26.797Z', collectedBy: { id: 19, name: 'Pinky Sharma' }, status: 'Posted', reversedAt: null, reversalReason: null, promise: null, approval: null, covers: [] };
    // The person on this phone is id 19 (the fake server's /mobile/me).
    const asBranch = (takenBy: number) => () => {
      money().loan.receipts = [{ ...receipt, collectedBy: { id: takenBy, name: 'Somebody' } }] as never;
      store.dispatch(branchActions.kept({ name: 'menu', value: { home: 'BRANCH', tabs: [], groups: [], buttons: [], permissions: ['collections:read', 'collections:edit'] } }));
    };
    setBranchTransport((async (config: ApiRequestConfig) => {
      calls.push({ method: config.method ?? 'GET', url: config.url, body: config.body });
      return { ...money().loan, receipts: [{ ...receipt, status: 'Reversed', reversalReason: 'Entered on the wrong loan' }] };
    }) as never);
    // Who took the money, even with the right: no button.
    let app = await launch('MfiLoanAccount', { loanId: 8 }, { setup: asBranch(19) });
    await app.press('RCT-00000427');
    expect(app.see('Reverse this payment')).toBe(false);
    await app.unmount();
    app = await launch('MfiLoanAccount', { loanId: 8 }, { setup: asBranch(20) });
    await app.press('RCT-00000427');
    await app.press('Reverse this payment');
    await app.type('Why', 'Entered on the wrong loan');
    await app.press('Reverse the payment');
    expect(sent('POST', '/mobile/branch/receipts/427/reverse')[0].body).toEqual({ reason: 'Entered on the wrong loan' });
    expect(app.see('Reversed: Entered on the wrong loan')).toBe(true);
    await app.unmount();
  });
});

describe('loading: the shared skeleton', () => {
  test('a file shows the detail bones until the first answer, a list the list bones, in both themes', () => {
    const React = require('react');
    const TestRenderer = require('react-test-renderer');
    const { Skeleton, SkeletonDetail, SkeletonList } = require('../src/common/components');
    const { ThemeContext } = require('../src/common/utils/provider/themeProvider');
    const themes = [require('../src/common/res/colors/LightTheme'), require('../src/common/res/colors/DarkTheme')].map(m => m.default ?? Object.values(m)[0]);
    for (const theme of themes) {
      expect(theme.themeColor.skeleton).not.toBe(theme.themeColor.cardColor);
      expect(theme.themeColor.skeleton).not.toBe(theme.themeColor.background);
      let tree: any;
      TestRenderer.act(() => {
        tree = TestRenderer.create(React.createElement(ThemeContext.Provider, { value: { theme, toggleTheme: () => undefined } }, React.createElement(SkeletonDetail), React.createElement(SkeletonList, { count: 2 })));
      });
      const bones = tree.root.findAllByType(Skeleton);
      expect(bones.length).toBeGreaterThan(10);
      expect(JSON.stringify(tree.toJSON())).toContain(theme.themeColor.skeleton);
      TestRenderer.act(() => tree.unmount());
    }
  });
});
