/** More tab: the profile with its numbers, the money tiles, and every other screen by section, each opening its screen. */
import { launch } from './helpers/flow';
import { MFI_ROUTES as R } from '../src/utils/const';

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
