import ReactTestRenderer from 'react-test-renderer';
import { App, launch } from './helpers/flow';
import { MFI_ROUTES as R } from '../src/utils/const';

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

describe('Home dashboard', () => {
  test('hero shows the date line, branch and the synced chip; the chip opens the sync queue', async () => {
    const app = await launch();
    expect(app.see('Tue, 08 Dec 2026 · Lucknow Branch · LKO01')).toBe(true);
    expect(app.see('All synced')).toBe(true);
    expect(app.see('14 to sync')).toBe(false);
    await app.press('All synced');
    app.expectRoute(R.SYNC_QUEUE);
    await app.unmount();
  });

  test('bell toasts the unread notifications', async () => {
    const app = await launch();
    await tapLabel(app, 'Notifications, 3 unread');
    expect(app.see('3 new: 1 sent back by credit')).toBe(true);
    await app.unmount();
  });

  test.each([
    ['New customer', R.NEW_CUSTOMER],
    ['Create group', R.CREATE_GROUP],
    ['Collect', 'Collect'],
    ['Sync', R.SYNC_QUEUE],
  ])('quick action "%s" goes to %s', async (label, route) => {
    const app = await launch();
    await tapLabel(app, label);
    app.expectRoute(route);
    await app.unmount();
  });

  test.each([
    ['Sent back by credit', R.APPLICATION_STATUS],
    ['GRT today', R.WORKLIST],
    ['4 members · ₹4,445', R.OVERDUE],
    ['Aadhaar or photo still to finish', R.WORKLIST],
  ])('attention row "%s" opens %s', async (label, route) => {
    const app = await launch();
    expect(app.see('Needs your attention')).toBe(true);
    await app.press(label);
    app.expectRoute(route);
    await app.unmount();
  });

  test('sent-back row opens the sent-back status, GRT row the GRT worklist', async () => {
    const sent = await launch();
    await sent.press('Sent back by credit');
    expect(sent.see('Kamla Yadav')).toBe(true);
    await sent.unmount();

    const grt = await launch();
    await grt.press('GRT today');
    expect(grt.see('GRT scheduled today')).toBe(true);
    await grt.unmount();
  });

  test('collection card shows the split by mode and opens the Collect tab', async () => {
    const app = await launch();
    for (const t of ['Split by mode', '₹21,480', '₹7,320', '₹7,650', 'Collected vs due']) {
      expect(app.see(t)).toBe(true);
    }
    await app.press('Split by mode');
    app.expectRoute('Collect');
    await app.unmount();
  });

  test('schedule: the open meeting starts the center meeting, a closed one says so', async () => {
    const app = await launch();
    await app.press('Sarai Center 03');
    expect(app.see('This meeting is already closed')).toBe(true);
    app.expectRoute('Home');
    await app.press('Rampur Center 04');
    app.expectRoute(R.CENTER_MEETING);
    await app.unmount();
  });

  test('Home stays mounted under the tabs: Collect rows with the same names still behave as on the Collect tab', async () => {
    const app = await launch();
    await app.press('Collect', { exact: true });
    app.expectRoute('Collect');
    await app.wait(2000);
    await app.press('Sarai Center 03');
    expect(app.see('This meeting is already closed')).toBe(true);
    await app.press('Rampur Center 04');
    app.expectRoute(R.CENTER_MEETING);
    await app.unmount();
  });

  test('a center card opens that center, the dashed card starts a new one', async () => {
    const app = await launch();
    await app.press('Kothi Center 02');
    app.expectRoute(R.CENTER_DETAIL);
    expect(app.see('KTH-C02 · Kothi')).toBe(true);
    await app.back();
    await app.press('Set up a village meeting place');
    app.expectRoute(R.CENTER_FORM);
    await app.unmount();
  });

  test('portfolio, week chart and activity feed are on the page; an activity row opens its screen or toasts', async () => {
    const app = await launch();
    for (const t of ['My portfolio', '₹38.2 L', '96 %', '2.8 %', '₹12.4 L · 41 loans', 'This week', '+4% vs last week', 'Recent activity']) {
      expect(app.see(t)).toBe(true);
    }
    await app.press('GRT passed');
    expect(app.see('GRT passed opens in a later release')).toBe(true);
    await app.press('KFS accepted');
    app.expectRoute(R.APPLICATION_STATUS);
    await app.unmount();
  });

  test('offline: amber chip, records-to-sync row and the waiting list; the chip opens the queue', async () => {
    const app = await launch(R.HOME, { offline: true });
    expect(app.see('14 to sync')).toBe(true);
    expect(app.see('All synced')).toBe(false);
    expect(app.see('Records to sync')).toBe(true);
    expect(app.see('Waiting to sync')).toBe(true);
    expect(app.see('Offline · portfolio numbers refresh when you are online.')).toBe(true);
    await app.press('Saved on this phone, waiting for internet');
    app.expectRoute(R.SYNC_QUEUE);
    await app.unmount();
  });

  test('long-press on the greeting flips the offline demo switch', async () => {
    const app = await launch();
    expect(app.see('All synced')).toBe(true);
    await ReactTestRenderer.act(async () => {
      app.tree.root.find(n => typeof n.props.onLongPress === 'function').props.onLongPress();
    });
    expect(app.see('14 to sync')).toBe(true);
    await app.unmount();
  });
});
