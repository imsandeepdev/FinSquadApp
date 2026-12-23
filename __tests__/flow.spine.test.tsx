import ReactTestRenderer from 'react-test-renderer';
import { App, fake, launch, settle } from './helpers/flow';
import { MFI_ROUTES as R } from '../src/utils/const';
import { store } from '../src/reduxSaga/Store';
import { sessionCleared } from '../src/reduxSaga/Slice/auth/authSlice';
import { homeRequests } from '../src/reduxSaga/Slice/home/homeSlice';
import { clock, heroStats, nextMeeting, shortMoney, stageCounts, weekAhead } from '../src/screens/Microfinance/Shell/Home/view';

jest.useFakeTimers();

/** Taps the control whose accessibilityLabel is exactly `label` (icon-only controls have no text). */
const tapLabel = (app: App, label: string) =>
  ReactTestRenderer.act(async () => {
    const hits = app.tree.root.findAll(n => n.props.accessibilityLabel === label && typeof n.props.onPress === 'function');
    if (!hits.length) {
      throw new Error(`No control labelled "${label}" on route ${app.route()}`);
    }
    hits[hits.length - 1].props.onPress({ nativeEvent: {} });
  });

describe('flow: Home -> Onboard (stage 1)', () => {
  test('Home lifecycle opens New customer, form saves into Customer onboarding', async () => {
    const app = await launch();
    app.expectRoute('Home');
    await app.press('Onboard');
    app.expectRoute(R.NEW_CUSTOMER);
    expect(app.see('Step 1 of 10')).toBe(true);
    await app.unmount();
  });
});

const act = (fn: () => unknown) => ReactTestRenderer.act(async () => { fn(); await settle(); });
const lastQuery = (path: RegExp) => [...fake.calls].reverse().find(c => path.test(c.path))!.query;
const today = { date: '2026-12-20', isToday: true };
/** A customer whose loan went to credit. */
const submitted = (name: string, mobile: string) => {
  const r = fake.seedCustomer('applied', { name, mobile });
  r.application!.status = 'Submitted';
  return r;
};
/** A day of work: two centers today and one later, one customer in onboarding, one with credit, one sent back, one sanctioned. */
const day = () => {
  fake.seedCenter({ name: 'Rampur Mahila', status: 'Active', meetingTime: '09:00', nextMeeting: { ...today, time: '09:00' } });
  fake.seedCenter({ name: 'Kothi Mahila', status: 'Active', meetingTime: '14:30', nextMeeting: { ...today, time: '14:30' } });
  fake.seedCenter({ name: 'Banthra Mahila', nextMeeting: { date: '2026-12-23', time: '10:00', isToday: false } });
  fake.seedCustomer('captured', { name: 'Asha Rani', mobile: '9812300001' });
  submitted('Rekha Yadav', '9812300002');
  fake.sendBack(submitted('Kamla Devi', '9812300003'), 'Amount is not clear');
  fake.sanction(submitted('Pushpa Devi', '9812300004'));
};
const home = (setup: () => void = day, params?: object) => launch(params ? R.HOME : 'MainApp', params, { stage: null, setup });

describe('Home dashboard: the server’s numbers', () => {
  beforeEach(() => jest.setSystemTime(new Date(2026, 11, 20, 11, 0)));

  test('the hero is the logged-in agent and today; the bell tells what is open', async () => {
    const app = await home();
    expect(app.see('Pinky Sharma · Field Officer')).toBe(true);
    expect(app.see('Sun, 20 Dec 2026 · Lucknow Branch · LKO01')).toBe(true);
    expect(app.see('Simran Kaur')).toBe(false);
    await tapLabel(app, 'Notifications, 6 open');
    expect(app.see('Sent back by credit: 1 · Payout papers to finish: 1 · Overdue: 1')).toBe(true);
    await app.press('All synced');
    app.expectRoute(R.SYNC_QUEUE);
    await app.unmount();
  });

  test.each([
    ['KYC pending: 1', 'Customers', /customers$/, 'segment=onboarding'],
    ['Center meetings today: 2', 'Centers', undefined, ''],
    ['Awaiting credit approval: 1', 'Customers', /customers$/, 'status=submitted'],
    ['Disbursements pending: 2', R.PAYOUTS, /payouts$/, 'status=pending'],
  ])('tile "%s" opens %s', async (label, route, path, query) => {
    const app = await home();
    await act(() => tapLabel(app, label));
    app.expectRoute(route);
    if (path) expect(lastQuery(path)).toContain(query);
    await app.unmount();
  });

  test.each([
    ['New customer', R.NEW_CUSTOMER],
    ['Create group', 'Centers'],
    ['Collect', 'Collect'],
    ['Payouts', R.PAYOUTS],
    ['Sync', R.SYNC_QUEUE],
  ])('quick action "%s" goes to %s', async (label, route) => {
    const app = await home();
    await tapLabel(app, label);
    app.expectRoute(route);
    await app.unmount();
  });

  test.each([
    ['Fix and send again', 'Customers', /customers$/, 'status=sentBack'],
    ['1 loan · ₹182', 'Collect', /collections$/, 'view=overdue'],
    ['Loans the credit team approved', R.PAYOUTS, /payouts$/, 'status=pending'],
    ['Payout papers to finish', R.PAYOUTS, /payouts$/, 'status=pending'],
  ])('attention row "%s" opens %s with its list', async (label, route, path, query) => {
    const app = await home();
    await app.press(label);
    app.expectRoute(route);
    expect(lastQuery(path)).toContain(query);
    await app.unmount();
  });

  test('today’s center meetings open the Centers tab on "Meeting today"', async () => {
    const app = await home();
    await app.press('Kothi Mahila 14:30'); // 09:00 is over
    app.expectRoute('Centers');
    await app.unmount();
  });

  test('collection: what came in, by mode, and what is left; it opens the Collect tab', async () => {
    const app = await home();
    for (const t of ['Today’s collection · 109 receipts', '₹18,754', '₹182 due today', '₹18,753', '₹18,754 · ₹364 left']) expect(app.see(t)).toBe(true);
    await app.press('Split by mode');
    app.expectRoute('Collect');
    await app.unmount();
  });

  test('next meeting is the first one still to come, and Start opens the live Collect tab', async () => {
    const app = await home();
    expect(app.see('02:30PM')).toBe(true);
    await app.press('Start');
    app.expectRoute('Collect');
    expect(app.see('Collected today')).toBe(true);
    await app.unmount();

    jest.setSystemTime(new Date(2026, 11, 20, 18, 0)); // today's are over: the next one is on Wednesday
    const evening = await home();
    expect(evening.see('Start')).toBe(false);
    await evening.press('Open', { exact: true });
    evening.expectRoute(R.CENTER_DETAIL);
    expect(evening.see('Banthra Mahila')).toBe(true);
    await evening.unmount();
  });

  test('schedule: both meetings of today, the earlier one marked; a row opens its center', async () => {
    const app = await home();
    expect(app.see('2 meetings')).toBe(true);
    expect(app.see('Time passed')).toBe(true);
    await app.press('09:00Rampur Mahila');
    app.expectRoute(R.CENTER_DETAIL);
    expect(app.see('Rampur Mahila')).toBe(true);
    await app.unmount();
  });

  test('portfolio, the next 7 days, centers and recent customers', async () => {
    const app = await home();
    for (const t of ['My portfolio', '₹15,165', 'across 2 loans', 'Paid out today', '₹14,823 · 1 loan', 'Next 7 days', 'instalments coming due', 'Wed, 23 Dec · 10:00 AM', 'Recent activity']) {
      expect(app.see(t)).toBe(true);
    }
    await app.press('Wed, 23 Dec · 10:00 AM');
    app.expectRoute(R.CENTER_DETAIL);
    await app.back();
    await app.press('Set up a village meeting place');
    app.expectRoute(R.CENTER_FORM);
    await app.unmount();
  });

  test('a recent customer opens where the server says, with the file loaded', async () => {
    const app = await home(() => { fake.seedCustomer('captured', { name: 'Asha Rani', mobile: '9812300001' }); });
    const row = app.tree.root.findAll(n => typeof n.props.onPress === 'function' && n.props.title === 'Asha Rani').pop()!;
    await act(() => row.props.onPress());
    expect(fake.calls.some(c => /customers\/\d+$/.test(c.path))).toBe(true);
    app.expectRoute(R.CONSENT);
    await app.unmount();
  });

  test('follow-ups are the overdue loans', async () => {
    const app = await home();
    await app.press('Follow-ups due · 1');
    app.expectRoute('Collect');
    expect(lastQuery(/collections$/)).toContain('view=overdue');
    await app.unmount();
  });

  test('a new agent: zeros and empty cards, no demo names', async () => {
    const app = await home(() => undefined);
    for (const t of ['No center meeting today.', 'New center']) expect(app.see(t)).toBe(true);
    for (const t of ['Rampur Center 04', 'Kamla Yadav', 'Savitri Verma', '₹38.2 L']) expect(app.see(t)).toBe(false);
    await app.unmount();
  });

  test('one part fails: the others show, its tile is "–" and not 0, Retry reads again', async () => {
    const app = await home(() => {
      day();
      fake.api().failNext.set('GET /mobile/payouts', [500, { error: 'Server error', code: 'SERVER' }]);
    });
    expect(app.see('Some numbers could not be refreshed')).toBe(true);
    expect(app.tree.root.findAll(n => n.props.accessibilityLabel === 'Disbursements pending: not known').length).toBeGreaterThan(0);
    expect(app.see('₹18,754')).toBe(true);
    await app.press('Retry');
    expect(app.see('Some numbers could not be refreshed')).toBe(false);
    await act(() => tapLabel(app, 'Disbursements pending: 2'));
    await app.unmount();
  });

  test('a role without collections (FORBIDDEN) has no money cards and no error', async () => {
    const app = await home(() => fake.api().failNext.set('GET /mobile/collections', [403, { error: 'No access', code: 'FORBIDDEN' }]));
    expect(app.see('Split by mode')).toBe(false);
    expect(app.see('could not')).toBe(false);
    await app.unmount();
  });

  test('no internet: the chip says Offline, the last numbers stay', async () => {
    const app = await home();
    for (const p of ['customers', 'centers', 'collections', 'payouts']) fake.api().failNext.set(`GET /mobile/${p}`, 'network');
    await act(() => app.tree.root.findAll(n => typeof n.props.onRefresh === 'function').pop()!.props.onRefresh());
    expect(app.see('Offline')).toBe(true);
    expect(app.see('₹18,754')).toBe(true);
    expect(app.see('to sync')).toBe(false); // the demo queue is not mixed in
    await app.unmount();
  });

  test('a logout while Home loads: the answers of the old login are dropped', async () => {
    const app = await home();
    await act(() => { store.dispatch(homeRequests.fetchHome()); store.dispatch(sessionCleared()); });
    expect(store.getState().home).toEqual(expect.objectContaining({ customers: null, collections: null, loadedAt: null }));
    await app.unmount();
  });

  test('the offline demo: records-to-sync chip and list, on a long press or the route param', async () => {
    const app = await home(day, { offline: true });
    expect(app.see('14 to sync')).toBe(true);
    expect(app.see('Waiting to sync')).toBe(true);
    await app.unmount();
    const other = await home();
    await act(() => other.tree.root.find(n => typeof n.props.onLongPress === 'function').props.onLongPress());
    expect(other.see('14 to sync')).toBe(true);
    await other.unmount();
  });
});

describe('Home’s counting rules', () => {
  const customer = (over: object) => ({ id: 1, step: 1, chip: { label: '', tone: 'warning', icon: '' }, application: null, ...over }) as any;
  const parts = (over: object = {}) => ({ customers: null, applications: null, centers: null, collections: null, payouts: null, ...over }) as any;

  test('KYC pending leaves out refused customers and those with an application; "+" when older ones were not read', () => {
    const items = [customer({}), customer({ chip: { tone: 'danger' } }), customer({ step: 2, application: { status: 'Draft' } }), customer({ chip: { tone: 'success' } })];
    const stat = heroStats(parts({ customers: { items, total: 80, more: true } }), new Date())[0];
    expect([stat.value, stat.more]).toEqual([2, true]);
    expect(heroStats(parts(), new Date()).map(s => s.value)).toEqual([null, null, null, null]);
  });

  test('drafts count at their stage, but not when some customers were left out', () => {
    const items = [customer({ step: 3, application: { status: 'Draft' } }), customer({ step: 3, application: { status: 'Cancelled' } }), customer({ step: 6, application: { status: 'Draft' } })];
    expect(stageCounts(parts({ customers: { items, total: 3, more: false } }))).toEqual(expect.objectContaining({ 2: 0, 3: 1, 6: 1 }));
    expect(stageCounts(parts({ customers: { items, total: 90, more: true } }))).toEqual(expect.objectContaining({ 3: 0, 6: 0 }));
  });

  test('the next 7 days: today from the server’s total, the others from the next instalment; a later one is not counted', () => {
    const loan = (nextDueDate: string | null, nextAmount: number, dueToday = 0) => ({ nextDueDate, nextAmount, dueToday });
    const week = weekAhead({ today: '2026-12-29', summary: { dueToday: 150.5 }, items: [loan('2026-12-29', 182, 150.5), loan('2027-01-01', 243), loan('2027-01-01', 100), loan('2027-01-05', 999), loan(null, 0)] } as any);
    expect(week.map(d => d.amount)).toEqual([150.5, 0, 0, 343, 0, 0, 0]);
    expect(week.map(d => d.day)).toEqual(['Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun', 'Mon']);
  });

  test('next meeting skips what is over and inactive centers; after the last one of today it is a later day', () => {
    const c = (id: number, date: string, time: string, isToday: boolean, status = 'Active') => ({ id, status, nextMeeting: { date, time, isToday } }) as any;
    const all = [c(1, '2026-12-23', '10:00', false), c(2, '2026-12-20', '14:30', true), c(3, '2026-12-20', '09:00', true), c(4, '2026-12-20', '08:00', true, 'Inactive'), { id: 5, status: 'Active', nextMeeting: null } as any];
    expect(nextMeeting(all, new Date(2026, 11, 20, 8, 0))!.id).toBe(3);
    expect(nextMeeting(all, new Date(2026, 11, 20, 11, 0))!.id).toBe(2);
    expect(nextMeeting(all, new Date(2026, 11, 20, 18, 0))!.id).toBe(1);
    expect(nextMeeting([], new Date())).toBeUndefined();
  });

  test('times and lakhs read well', () => {
    expect([clock('00:15'), clock('12:00'), clock('14:30')].map(x => `${x.time} ${x.meridiem}`)).toEqual(['12:15 AM', '12:00 PM', '02:30 PM']);
    expect([shortMoney(99999), shortMoney(3820000)]).toEqual(['₹99,999', '₹38.2 L']);
  });
});
