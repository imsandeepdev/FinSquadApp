import ReactTestRenderer from 'react-test-renderer';
import { App, fake, launch, settle } from './helpers/flow';
import { MFI_ROUTES as R } from '../src/utils/const';
import { store } from '../src/reduxSaga/Store';
import { sessionCleared } from '../src/reduxSaga/Slice/auth/authSlice';
import { homeRequests } from '../src/reduxSaga/Slice/home/homeSlice';
import { STAGE_TARGETS, attentionItems, clock, heroStats, nextCenter, openMeetings, stageCounts } from '../src/screens/Microfinance/Shell/Home/view';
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

  test('the hero is the logged-in agent; the bell opens the notifications (77)', async () => {
    const app = await home();
    expect(app.see('Pinky Sharma · Field Officer')).toBe(true);
    await tapLabel(app, 'Notifications, 2 new');
    app.expectRoute(R.NOTIFICATIONS);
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
    await tapLabel(other, 'Overdue: ₹266 · 1');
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

  test('the meetings are tickets with the three amounts; a ticket opens the center sheet (24, 70, 87), which opens the meeting', async () => {
    const app = await home();
    for (const t of ['Meetings', 'Walk 0550', 'Closed', 'Center PLT360', 'To collect', 'Received', 'Left']) expect([t, app.see(t)]).toEqual([t, true]);
    await tapLabel(app, 'Walk 0550, Closed');
    for (const path of ['/mobile/centers/6', '/mobile/meetings/6', '/mobile/receipts']) expect([path, fake.calls.some(c => c.path === path)]).toEqual([path, true]);
    expect(lastQuery(/receipts$/)).toContain('view=waiting');
    expect(app.see('Durga DF')).toBe(true); // the group, with its own three amounts
    await app.press('Go to the meeting');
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

  test('loans and disbursement, and the centers; the week chart, the efficiency figures and the activity feed are not on Home', async () => {
    const app = await home();
    for (const t of ['Loans and disbursement', 'This month', '2 · ₹40,000', 'Waiting', 'Running loans', 'Outstanding', 'My centers']) expect([t, app.see(t)]).toEqual([t, true]);
    for (const t of ['This week', 'My portfolio', 'Recent activity', '83.8%']) expect([t, app.see(t)]).toEqual([t, false]);
    await app.press('Set up a village meeting place');
    app.expectRoute(R.CENTER_FORM);
    await app.unmount();
  });

  test('Loan life cycle card and My centers cards: total, due at the meeting, "+ Group" opens the form', async () => {
    const app = await home();
    for (const t of ['in progress', 'My centers', 'All centers', 'Due at the meeting']) expect([t, app.see(t)]).toEqual([t, true]);
    expect(app.text()).toMatch(/BAN-C0\d · \d+ members? · \d+ groups?/);
    await app.press('Group', { exact: true });
    app.expectRoute(R.CREATE_GROUP);
    await app.unmount();
  });

  test('the new parts of 74: cash with me, do today, overdue by group, who to call; a part the server does not send is not drawn', async () => {
    const none = await home();
    for (const t of ['Cash with me', 'To call or visit today']) expect([t, none.see(t)]).toEqual([t, false]);
    await none.unmount();

    const app = await home(() => Object.assign(money().home, {
      cash: {
        inHand: 758, fromEarlier: 433, limit: 50000, overLimit: false, opening: 433, collectedToday: 325, depositedToday: 0,
        groups: [{ group: 'Laxmi Mahila', center: 'Kothi', customers: 1, amount: 433 }], refused: { amount: 40, by: 'Rajesh Tiwari', note: 'One ₹10 note is missing' },
        waiting: { deposit: { count: 2, amount: 758 }, count: { count: 3, amount: 1699 }, check: { count: 7, amount: 1000 }, approve: { count: 0, amount: 0 } },
      },
      follow: { total: 2, items: [{ loanId: 8, customerId: 36, name: 'Chanda Kumari', group: 'Test YRE', center: 'Gosainganj', phone: '9800000001', why: 'PROMISE_BROKEN', amount: 2011, promise: { date: '2026-12-26', amount: 100 } }] },
      contact: { from: '00:00', to: '23:59' },
      payoutsToDo: { total: 8, items: [{ customerId: 62, name: 'Durga Verma', text: 'Co-applicant verified' }] },
      groupsToFinish: { total: 2, items: [{ groupId: 1, name: 'Group1', center: 'Center One', members: 1, status: 'Forming' }] },
      overdue: { customers: 5, amount: 102763, groups: [{ group: 'Test YRE', center: 'Gosainganj', customers: 5, amount: 102763, daysLate: 394 }] },
    }));
    for (const t of [
      'Cash with me', '₹758', '₹433 is from earlier days', 'Morning', 'Taken today', 'Laxmi Mahila', '₹2,699 with the branch',
      'Do today', 'Deposit refused · ₹40', 'Rajesh Tiwari: One ₹10 note is missing', 'Papers before the payout', 'Finish Group1', 'Customer files to finish',
      'Test YRE', 'Gosainganj · 5 customers · 394 days late', 'To call or visit today', 'Chanda Kumari', 'Broke a promise',
    ]) expect([t, app.see(t)]).toEqual([t, true]);
    await app.press('Gosainganj · 5 customers · 394 days late'); // the overdue list, on that group
    app.expectRoute('Collect');
    expect(lastQuery(/collections$/)).toContain('view=overdue');
    expect(lastQuery(/collections$/)).toMatch(/q=Test(\+|%20)YRE/);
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
    expect(attentionItems(d).find(i => i.title === 'Sent back by credit')!.sub).toBe('Rekha Yadav and 2 more');
  });

  test('closed meetings are not "open"; with none today the next center is a later day', () => {
    const d = data();
    expect(openMeetings(d).map(m => m.name)).toEqual(['Center PLT360']);
    d.centers[0].nextMeeting = { date: '2026-12-30', time: '10:00', isToday: false };
    expect(nextCenter(d)!.id).toBe(6);
  });

  test('times read well', () => {
    expect([clock('00:15'), clock('12:00'), clock('14:30')].map(x => `${x.time} ${x.meridiem}`)).toEqual(['12:15 AM', '12:00 PM', '02:30 PM']);
  });
});
