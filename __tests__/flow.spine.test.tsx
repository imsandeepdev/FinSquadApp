import ReactTestRenderer from 'react-test-renderer';
import { App, fake, launch, settle } from './helpers/flow';
import { MFI_ROUTES as R } from '../src/utils/const';
import { store } from '../src/reduxSaga/Store';
import { sessionCleared } from '../src/reduxSaga/Slice/auth/authSlice';
import { homeRequests } from '../src/reduxSaga/Slice/home/homeSlice';
import { STAGE_TARGETS, activityTarget, attentionItems, clock, heroStats, nextCenter, openMeetings, shortMoney, stageCounts } from '../src/screens/Microfinance/Shell/Home/view';
import { STAGES } from '../src/screens/Microfinance/const';
import { money } from './helpers/fakeMoney';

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

describe('flow: Home -> a stage list (stage 1)', () => {
  test('a lifecycle tile opens the customers waiting in that stage; New customer opens the form', async () => {
    const app = await launch();
    app.expectRoute('Home');
    await app.press('Onboard');
    app.expectRoute('Customers');
    expect(lastQuery(/customers$/)).toContain('stage=1');
    await app.unmount();
    const again = await launch();
    await tapLabel(again, 'New customer');
    again.expectRoute(R.NEW_CUSTOMER);
    expect(again.see('Step 1 of 10')).toBe(true);
    await again.unmount();
  });
});

const act = (fn: () => unknown) => ReactTestRenderer.act(async () => { fn(); await settle(); });
function lastQuery(path: RegExp) {
  return [...fake.calls].reverse().find(c => path.test(c.path))!.query;
}
const home = (setup: () => void = () => undefined, params?: object) => launch(params ? R.HOME : 'MainApp', params, { stage: null, setup });
const homeCalls = () => fake.calls.filter(c => c.path === '/mobile/home').length;

describe('Home dashboard: one call (74), the server’s numbers', () => {
  beforeEach(() => jest.setSystemTime(new Date(2026, 11, 23, 9, 0)));

  test('one call fills the screen; the old separate lists are not read', async () => {
    const app = await home();
    expect(homeCalls()).toBeGreaterThan(0);
    for (const p of ['/mobile/centers', '/mobile/collections', '/mobile/payouts']) expect(fake.calls.some(c => c.path === p)).toBe(false);
    expect(fake.calls.some(c => c.path === '/mobile/customers')).toBe(false);
    await app.unmount();
  });

  test('the hero is the logged-in agent; the bell tells what is open', async () => {
    const app = await home();
    expect(app.see('Pinky Sharma · Field Officer')).toBe(true);
    await tapLabel(app, 'Notifications, 5 open');
    expect(app.see('Sent back by credit: 1 · Overdue: 1 · Disburse pending: 3 · Center meetings today: 1 · KYC pending: 13')).toBe(true);
    await app.unmount();
  });

  test.each([
    ['KYC pending: 13', 'Customers', /customers$/, 'stage=1'],
    ['Waiting for the credit team: 1', 'Customers', /customers$/, 'stage=7'],
    ['Disburse pending: 3', R.PAYOUTS, /payouts$/, 'status=pending'],
  ])('tile "%s" opens %s with its list', async (label, route, path, query) => {
    const app = await home();
    await act(() => tapLabel(app, label));
    app.expectRoute(route);
    expect(lastQuery(path)).toContain(query);
    await app.unmount();
  });

  test('GRT today: one group opens that group; the tile count is the server’s', async () => {
    const app = await home(() => {
      const g = fake.seedGroup(fake.seedCenter().id);
      Object.assign(money().home, { counts: { ...money().home.counts, grtToday: 1 }, grtToday: [{ groupId: g.id, name: 'Durga', center: { id: 1, code: 'JAB-C01', name: 'Rampur' }, members: 4, scheduledFor: null }] });
    });
    await act(() => tapLabel(app, 'Group recognition tests today: 1'));
    app.expectRoute(R.GROUP);
    await app.unmount();
  });

  test('the attention rows open their lists', async () => {
    const app = await home();
    await app.press('Rekha Yadav');
    app.expectRoute('Customers');
    expect(lastQuery(/customers$/)).toContain('status=sentBack');
    await app.unmount();
    const other = await home();
    await other.press('1 customer · ₹266');
    other.expectRoute('Collect');
    expect(lastQuery(/collections$/)).toContain('view=overdue');
    await other.unmount();
  });

  test('collection: collected of due, by mode; it opens the Collect tab', async () => {
    const app = await home();
    for (const t of ['Today’s collection', 'of ₹40 due today', '₹40 · ₹0 left']) expect(app.see(t)).toBe(true);
    await app.press('Split by mode');
    app.expectRoute('Collect');
    await app.unmount();
  });

  test('schedule: today’s meetings with their status; a row opens the live meeting', async () => {
    const app = await home();
    for (const t of ['2 meetings', 'Walk 0550', 'Closed', 'Scheduled']) expect([t, app.see(t)]).toEqual([t, true]);
    await app.press('10:00Center PLT360');
    app.expectRoute(R.CENTER_MEETING);
    await app.unmount();
  });

  test('the next meeting is the first one not closed; its strip opens the live meeting', async () => {
    const app = await home();
    expect(app.see('Center PLT360 meets at 10:00 AM')).toBe(true);
    await app.press('Start', { exact: true });
    app.expectRoute(R.CENTER_MEETING);
    await app.unmount();
  });

  test('this week, portfolio, centers and recent activity', async () => {
    const app = await home();
    for (const t of ['This week', '₹220', 'Dark = collected · light = still due', 'My portfolio', '₹39,112', '83.8%', 'target 95% · last 30 days', 'limit 3%', 'Paid out this month', '₹40,000 · 2 loans', 'Meena Kumari, Sunita Devi', 'Recent activity', 'Receipt reversed · Meena Kumari']) {
      expect([t, app.see(t)]).toEqual([t, true]);
    }
    await app.press('Set up a village meeting place');
    app.expectRoute(R.CENTER_FORM);
    await app.unmount();
  });

  test('an activity row opens its loan', async () => {
    const app = await home();
    await app.press('Instalment collected · Meena Kumari');
    app.expectRoute(R.LOAN_ACCOUNT);
    await app.unmount();
  });

  test('follow-ups are the overdue customers and their promises', async () => {
    const app = await home(() => { money().home.promises = { today: 2, broken: 1 }; });
    expect(app.see('1 broken promise')).toBe(true);
    expect(app.see('2 promised today')).toBe(true);
    await app.press('Follow-ups due · 1');
    app.expectRoute('Collect');
    expect(lastQuery(/collections$/)).toContain('view=overdue');
    await app.unmount();
  });

  test('Create group: only the centers that may take a group, then the form for that center', async () => {
    const app = await home(() => { money().home.centers[1].canCreateGroup = false; });
    await tapLabel(app, 'Create group');
    expect(app.see('Choose the center where it meets')).toBe(true);
    expect(app.see('BAN-C04 · 1 group')).toBe(false);
    await app.press('BAN-C06 · 1 group');
    app.expectRoute(R.CREATE_GROUP);
    await app.unmount();
  });

  test('a role without collections: the money parts come null and their cards are left out, no ₹0', async () => {
    const app = await home(() => Object.assign(money().home, { collection: null, overdue: null, promises: null, week: null, portfolio: null, meetings: null }));
    for (const t of ['Split by mode', 'My portfolio', 'This week', 'Today’s schedule', 'Follow-ups due']) expect(app.see(t)).toBe(false);
    expect(app.see('could not')).toBe(false);
    await app.unmount();
  });

  test('no internet: the last numbers stay with "Offline"; Retry reads again', async () => {
    const app = await home();
    fake.api().failNext.set('GET /mobile/home', 'network');
    await act(() => app.tree.root.findAll(n => typeof n.props.onRefresh === 'function').pop()!.props.onRefresh());
    expect(app.see('Offline')).toBe(true);
    expect(app.see('of ₹40 due today')).toBe(true);
    const before = homeCalls();
    await app.press('Retry');
    expect(homeCalls()).toBe(before + 1);
    await app.unmount();
  });

  test('a logout while Home loads: the answer of the old login is dropped', async () => {
    const app = await home();
    await act(() => { store.dispatch(homeRequests.fetchHome()); store.dispatch(sessionCleared()); });
    expect(store.getState().home).toEqual(expect.objectContaining({ data: null, loadedAt: null }));
    await app.unmount();
  });

  test('the offline demo: records-to-sync chip and list, on a long press or the route param', async () => {
    const app = await home(undefined, { offline: true });
    expect(app.see('14 to sync')).toBe(true);
    expect(app.see('Waiting to sync')).toBe(true);
    await app.unmount();
    const other = await home();
    await act(() => other.tree.root.find(n => typeof n.props.onLongPress === 'function').props.onLongPress());
    expect(other.see('14 to sync')).toBe(true);
    await other.unmount();
  });
});

describe('flow: a Home stage tile lists that stage, with center chips', () => {
  test('stage 1 with its center chips; a chip narrows the list; "All customers" leaves the stage', async () => {
    const app = await launch('MainApp', undefined, {
      stage: null,
      setup: () => {
        const c = fake.seedCenter({ name: 'Rampur Mahila' });
        fake.seedCustomer('captured', { name: 'Asha Rani', mobile: '9812300001' }).centerId = c.id;
        fake.seedCustomer('captured', { name: 'Gita Devi', mobile: '9812300002' });
      },
    });
    await app.press('Onboard');
    app.expectRoute('Customers');
    for (const t of ['Stage 1 of 10 · Onboard · 2', 'Asha Rani', 'Gita Devi', 'Rampur Mahila']) expect(app.see(t)).toBe(true);
    await app.press('Rampur Mahila');
    expect(lastQuery(/customers$/)).toMatch(/centerId=\d+/);
    expect(app.see('Gita Devi')).toBe(false);
    await app.press('All customers');
    expect(lastQuery(/customers$/)).not.toContain('stage=');
    await app.unmount();
  });
});

describe('Home’s view rules (74)', () => {
  const data = () => JSON.parse(JSON.stringify(money().home));

  test('no answer yet: every tile is "–", never 0, and no attention row', () => {
    expect(heroStats(null).map(s => s.value)).toEqual([null, null, null, null]);
    expect(attentionItems(null)).toEqual([]);
    expect(stageCounts(null)).toEqual({});
  });

  test('tiles and stage badges are the server’s counts', () => {
    const d = data();
    expect(heroStats(d).map(s => s.value)).toEqual([13, 0, 1, 3]);
    expect(stageCounts(d)).toEqual(expect.objectContaining({ 1: 13, 5: 5, 8: 3, 10: 2 }));
  });

  test('the tiles open the stage they are named for (stage numbers come from STAGES, not typed by hand)', () => {
    const d = data();
    const stageKey = (to: any) => STAGES[to.params.stage - 1].key;
    const [kyc, grt, credit] = heroStats(d).map(s => s.to);
    expect([stageKey(kyc), stageKey(grt), stageKey(credit)]).toEqual(['onboard', 'group', 'approval']);
    expect(STAGE_TARGETS.map(stageKey)).toEqual(STAGES.map(s => s.key));
  });

  test('sent back names the first customer and how many more', () => {
    const d = { ...data(), counts: { ...data().counts, sentBack: 3 } };
    expect(attentionItems(d)[0].sub).toBe('Rekha Yadav and 2 more');
  });

  test('closed meetings are not "open"; with none today the next center is a later day', () => {
    const d = data();
    expect(openMeetings(d).map(m => m.name)).toEqual(['Center PLT360']);
    d.centers[0].nextMeeting = { date: '2026-12-30', time: '10:00', isToday: false };
    expect(nextCenter(d)!.id).toBe(6);
  });

  test('an activity opens the group, else the loan, else the customer', () => {
    const a = { at: '', actor: null, action: '', title: '', tone: 'info', detail: null, name: null };
    expect(activityTarget({ ...a, groupId: 5, loanId: 9, customerId: 1 })).toEqual({ route: R.GROUP, params: { groupId: 5 } });
    expect(activityTarget({ ...a, loanId: 9, customerId: 1 })).toEqual({ route: R.LOAN_ACCOUNT, params: { loanId: 9 } });
    expect(activityTarget({ ...a, customerId: 1 })).toEqual({ customerId: 1 });
    expect(activityTarget(a)).toBeNull();
  });

  test('times and lakhs read well', () => {
    expect([clock('00:15'), clock('12:00'), clock('14:30')].map(x => `${x.time} ${x.meridiem}`)).toEqual(['12:15 AM', '12:00 PM', '02:30 PM']);
    expect([shortMoney(99999), shortMoney(3820000)]).toEqual(['₹99,999', '₹38.2 L']);
  });
});
