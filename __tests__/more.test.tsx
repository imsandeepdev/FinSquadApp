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

test('the officer’s card opens My profile: details, who to call, the branch office, this phone; Settings opens the settings', async () => {
  const { Linking } = require('react-native');
  const openURL = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined);
  const app = await launch('MainApp');
  await app.press('More', { exact: true });
  await app.press('Pinky Sharma');
  app.expectRoute(R.MY_PROFILE);
  for (const t of ['My profile', 'Staff ID EMP0019', 'My details', 'Who I report to', fake.USER.branchManager.name, 'Branch Manager', 'You report to them', 'Area Manager', 'If the branch cannot help', 'Logged in', 'Branch office', 'This phone', 'Approved']) {
    expect(app.see(t)).toBe(true);
  }
  // All of it is the server's (2): the one the officer reports to first, and no sample text.
  for (const t of ['Suresh Chandra', 'Relationship Manager', 'Vikram Singh', '98100 00018', '1st Floor, 24 Hazratganj']) expect(app.see(t)).toBe(true);
  expect(app.see('Sample details')).toBe(false);
  expect(app.see(fake.USER.branchManager.mobile.replace(/^(\d{5})(\d{5})$/, '$1 $2'))).toBe(true);
  await app.press('Call'); // every card has one: the dialer opens with that person's number
  expect(openURL.mock.calls.pop()![0]).toMatch(/^tel:\d{10}$/);
  await app.press('Open in Maps');
  expect(openURL.mock.calls.pop()![0]).toMatch(/^https:\/\/www\.google\.com\/maps\/search\/\?api=1&query=[\d.]+,[\d.]+$/);
  await app.press('Settings');
  app.expectRoute(R.PROFILE);
  openURL.mockRestore();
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

test('Settings: grouped rows, Change password opens its sheet, the ID card is not a link, no made-up offline numbers', async () => {
  const app = await launch(R.PROFILE);
  for (const t of ['Settings', 'Appearance', 'Dark mode', 'App language', 'Security', 'Change password', 'This phone', 'Work', 'MF01 · Microfinance (JLG)', 'Data on this phone', 'Everything is on the server', 'Log out']) {
    expect(app.see(t)).toBe(true);
  }
  expect(app.see('86 customers')).toBe(false);
  expect(app.see('Log out is blocked')).toBe(false);
  await app.press('Change password');
  expect(app.see('Current password')).toBe(true);
  // The ID card only shows who is logged in: no way to My profile from here.
  expect(app.see('My profile')).toBe(false);
  expect(app.see('Staff ID EMP0019')).toBe(true);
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
