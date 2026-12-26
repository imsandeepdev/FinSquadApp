/** More tab: the profile with its numbers, the money tiles, and every other screen by section, each opening its screen. */
import ReactTestRenderer from 'react-test-renderer';
import { fake, launch } from './helpers/flow';
import { MFI_ROUTES as R } from '../src/utils/const';
import { keepPending, loadPending } from '../src/reduxSaga/Config';
import { authActions } from '../src/reduxSaga/Slice/auth/authSlice';
import { store } from '../src/reduxSaga/Store';
import CallButton from '../src/screens/Microfinance/CallButton';

jest.useFakeTimers();

test('profile, numbers and tiles; a tile opens its screen; nothing is listed twice', async () => {
  const app = await launch('MainApp');
  await app.press('More', { exact: true });
  for (const t of ['Pinky Sharma', 'Field Officer', 'EMP0019', 'LKO01', 'Microfinance (JLG)', 'Cash in hand', 'Your work', 'Account', 'Role views (demo)', 'v2.4.0', 'This phone: Test Phone']) {
    expect(app.see(t)).toBe(true);
  }
  expect(app.text().split('Overdue list').length - 1).toBe(1); // a tile, not also a row

  await app.press('Disburse status', { exact: true });
  app.expectRoute(R.PAYOUTS);
  await app.back();
  await app.press('Overdue list', { exact: true });
  app.expectRoute('Collect');
  await app.unmount();
});

test('collapsing header: Home carries chips and More a line that fade into the header', async () => {
  const app = await launch('MainApp');
  expect(app.text()).toMatch(/\d+ KYC\d+ GRT\d+ credit\d+ disburse/);
  await app.press('More', { exact: true });
  expect(app.text()).toMatch(/Pinky Sharma · \d+ Centers · \d+ In progress/);
  await app.unmount();
});

test('Help shows the Branch Manager of the login with Call; without a mobile there is no button', async () => {
  const app = await launch();
  await app.press('More');
  await app.press('Help');
  app.expectRoute(R.HELP);
  expect(app.see('Ramesh Kumar')).toBe(true);
  expect(app.see('Your Branch Manager')).toBe(true);
  const callButtons = () => app.tree.root.findAllByType(CallButton).length;
  expect(callButtons()).toBe(1);
  await ReactTestRenderer.act(async () => { store.dispatch(authActions.userLoaded({ ...(fake.USER as any), branchManager: { name: 'Ramesh Kumar', mobile: null } })); });
  expect(callButtons()).toBe(0);
  await ReactTestRenderer.act(async () => { store.dispatch(authActions.userLoaded({ ...(fake.USER as any), branchManager: null })); });
  expect(app.see('Ask at your branch')).toBe(true);
  await app.unmount();
});

test('Follow-ups opens the overdue list with only the open promises; the whole list is one tap away', async () => {
  const app = await launch();
  await app.press('More');
  await app.press('Follow-ups');
  expect([...fake.calls].reverse().find(c => c.path === '/mobile/collections')!.query).toContain('view=overdue');
  expect(app.see('Only loans with a promise to pay that is not kept yet.')).toBe(true);
  await app.press('Show the whole overdue list');
  expect(app.see('Only loans with a promise to pay that is not kept yet.')).toBe(false);
  await app.unmount();
});

test('dark mode is kept on the phone, so it is still on after a logout or a restart', async () => {
  await keepPending('theme.mode', null);
  const app = await launch(R.PROFILE);
  const toggle = app.tree.root.findAll(n => typeof n.props.onValueChange === 'function' && n.props.value === false)[0];
  await ReactTestRenderer.act(async () => { toggle.props.onValueChange(true); });
  expect(await loadPending('theme.mode')).toBe('dark');
  await app.unmount();
  const again = await launch(R.PROFILE);
  expect(again.tree.root.findAll(n => typeof n.props.onValueChange === 'function' && n.props.value === true).length).toBeGreaterThan(0);
  await keepPending('theme.mode', null);
  await again.unmount();
});

test('the Collect tab is already open: Follow-ups still filters, and "Overdue list" after it shows the whole list', async () => {
  const app = await launch();
  const hint = 'Only loans with a promise to pay that is not kept yet.';
  await app.press('Collect'); // the tab is mounted from now on
  await app.press('More');
  await app.press('Follow-ups');
  expect(app.see(hint)).toBe(true);
  await app.press('More');
  await app.press('Overdue list');
  expect(app.see(hint)).toBe(false);
  await app.unmount();
});
