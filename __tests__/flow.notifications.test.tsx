/** Notifications (77, 78): the bell's count comes from Home (74), the list marks itself read, a line opens the screen `opens` names. */
import ReactTestRenderer from 'react-test-renderer';
import { App, fake, launch, settle } from './helpers/flow';
import { money } from './helpers/fakeMoney';
import { MFI_ROUTES as R } from '../src/common/utils/const';
import { StatusChip } from '../src/common/components';
import { notificationGroups, notificationIcon, notificationTarget } from '../src/reduxSaga/Helper/home/homeHelper';

jest.useFakeTimers();

const bell = (app: App) => app.tree.root.findAll(n => typeof n.props.accessibilityLabel === 'string' && n.props.accessibilityLabel.startsWith('Notifications') && typeof n.props.onPress === 'function')[0];
const tapBell = (app: App) => ReactTestRenderer.act(async () => { bell(app).props.onPress(); await settle(); });
const paths = () => fake.calls.map(c => `${c.method} ${c.path}`);

test('the bell shows the unread count of Home; the list is read (78, largest id) as soon as it shows, and the count is gone back on Home', async () => {
  const app = await launch();
  expect(bell(app).props.accessibilityLabel).toBe('Notifications, 2 new');
  await tapBell(app);
  app.expectRoute(R.NOTIFICATIONS);
  expect(['Today', 'Earlier', 'Sent back by credit', 'Rekha Yadav · See what to fix', 'Autopay failed', 'Deposit approved'].every(t => app.see(t))).toBe(true);
  expect(app.tree.root.findAll(n => n.type === StatusChip && n.props.label === 'New')).toHaveLength(2); // one red mark per unread line, as many as the bell said
  const read = fake.calls.find(c => c.path === '/mobile/notifications/read')!;
  expect(read.body).toEqual({ upTo: 4124 });
  await app.back();
  expect(bell(app).props.accessibilityLabel).toBe('Notifications');
  await app.unmount();
});

test('nothing unread: no count, and 78 is not sent', async () => {
  const app = await launch('MainApp', undefined, { setup: () => { money().notifications.forEach(n => { n.read = true; }); money().home.notifications = { unread: 0 }; } });
  expect(bell(app).props.accessibilityLabel).toBe('Notifications');
  await tapBell(app);
  expect(paths()).toContain('GET /mobile/notifications');
  expect(paths()).not.toContain('POST /mobile/notifications/read');
  await app.unmount();
});

test('a line opens its screen: the loan account, cash in hand, the application status of her file', async () => {
  const app = await launch(R.NOTIFICATIONS);
  await app.press('Autopay failed');
  app.expectRoute(R.LOAN_ACCOUNT);
  await app.back();
  await app.press('Deposit approved');
  app.expectRoute(R.CASH);
  await app.back();
  await app.press('Sent back by credit');
  expect(paths()).toContain('GET /mobile/customers/1649'); // her file first: the status screen reads what to fix from it
  app.expectRoute(R.APPLICATION_STATUS);
  await app.unmount();
});

test('offline: a plain message with "Try again"', async () => {
  const app = await launch(R.NOTIFICATIONS, undefined, { setup: () => fake.api().failNext.set('GET /mobile/notifications', 'network') });
  expect(app.see('Could not load the notifications')).toBe(true);
  await app.press('Try again');
  expect(app.see('Sent back by credit')).toBe(true);
  await app.unmount();
});

test('helpers: unknown kinds and screens are harmless; Today and Earlier come from `at`', () => {
  const n = (over: object) => ({ id: 1, at: '2026-12-24T07:00:00.000Z', kind: 'CREDIT', tone: 'info' as const, title: 't', name: null, detail: null, read: true, ...over });
  expect(notificationIcon('SOMETHING_NEW')).toBe('bell');
  expect(notificationTarget(n({ opens: 'SOMETHING_NEW' }))).toBeNull();
  expect(notificationTarget(n({ opens: 'LOAN', loanId: null }))).toBeNull();
  expect(notificationTarget(n({ opens: 'GROUP', groupId: 7 }))).toEqual({ route: R.GROUP, params: { groupId: 7 } });
  expect(notificationTarget(n({ opens: 'CUSTOMER', customerId: 5 }))).toEqual({ customerId: 5 });
  const groups = notificationGroups([n({ id: 2 }), n({ id: 1, at: '2026-12-20T07:00:00.000Z' })], new Date('2026-12-24T12:00:00.000Z'));
  expect(groups.map(g => [g.title, g.items.map(i => i.id)])).toEqual([['Today', [2]], ['Earlier', [1]]]);
});
