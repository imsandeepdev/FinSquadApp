import { App, fake, launch } from './helpers/flow';
import * as roleProvider from '../src/utils/provider/roleProvider';
import { MFI_ROUTES as R } from '../src/utils/const';
import { getAuthToken } from '../src/reduxSaga/Config';
import { store } from '../src/reduxSaga/Store';

jest.useFakeTimers();

const MOBILE = '10-digit mobile';

/** Fills the form like a user and taps Log in; the fake API answers inside the tap. */
const logIn = async (app: App, password: string, mobile = fake.AGENT.mobile) => {
  await app.type(MOBILE, mobile);
  await app.type('Password', password);
  await app.press('Log in');
};

describe('flow: Splash and Login', () => {
  test('Splash with no saved session hands over to Login', async () => {
    const app = await launch('Splash');
    app.expectRoute('Login');
    expect(app.see('Welcome back')).toBe(true);
    await app.unmount();
  });

  test('Splash with a saved, valid token checks it with /mobile/me and opens Home', async () => {
    const app = await launch('Splash', undefined, { savedToken: true });
    expect(fake.calls.map(c => `${c.method} ${c.path}`).slice(0, 2)).toEqual(['GET /mobile/me', 'GET /mobile/lookups']);
    app.expectRoute('Home');
    await app.unmount();
  });

  test('Splash with an expired token (401 TOKEN_INVALID) clears it and opens Login', async () => {
    const app = await launch('Splash', undefined, {
      savedToken: true,
      setup: () => fake.api().failNext.set('GET /mobile/me', [401, { error: 'invalid or expired token', code: 'TOKEN_INVALID' }]),
    });
    app.expectRoute('Login');
    expect(getAuthToken()).toBeNull();
    await app.unmount();
  });

  test('right credentials land on Home, with the token saved and the lookups loaded', async () => {
    const app = await launch('Login');
    await logIn(app, fake.AGENT.password);
    app.expectRoute('Home');
    expect(app.see('Loan lifecycle')).toBe(true);
    expect(getAuthToken()).toMatch(/^tok-/);
    const login = fake.calls.find(c => c.path === '/mobile/auth/login')!;
    expect(login.body).toMatchObject({ mobile: fake.AGENT.mobile, deviceId: 'test-device-id', platform: 'ios' });
    expect(login.auth).toBeUndefined();
    expect(store.getState().master.lookups).not.toBeNull();
    await app.unmount();
  });

  test('Login greets, and the session card shows the real device (react-native-device-info)', async () => {
    const app = await launch('Login');
    expect(app.see('Welcome back')).toBe(true);
    expect(app.see('This phone gets its own session')).toBe(true);
    expect(app.see('Test Phone')).toBe(true); // getDeviceName(), not a hard-coded model
    expect(app.see('iOS 18.3')).toBe(true);
    expect(app.see('App 2.4.0')).toBe(true);
    await app.unmount();
  });

  test('there is no role picker: the role comes from the server', async () => {
    const app = await launch('Login');
    ['Field Officer', 'Credit Officer', 'Branch Manager', 'sign in as'].forEach(t => expect(app.see(t)).toBe(false));
    await app.unmount();
  });

  test('Log in stays disabled until a 10-digit mobile and a password are filled', async () => {
    const app = await launch('Login');
    await expect(app.press('Log in')).rejects.toThrow('disabled');
    await app.type(MOBILE, '98100');
    await app.type('Password', 'x');
    await expect(app.press('Log in')).rejects.toThrow('disabled');
    await app.type(MOBILE, fake.AGENT.mobile);
    await app.press('Log in');
    await app.unmount();
  });

  test('a mobile not starting 6-9 is caught on the phone and never sent', async () => {
    const app = await launch('Login');
    await logIn(app, 'secret1', '1234567890');
    app.expectRoute('Login');
    expect(app.see('A mobile number starts with 6, 7, 8 or 9.')).toBe(true);
    expect(fake.calls).toHaveLength(0);
    await app.unmount();
  });

  test('wrong password shows the server message with the attempts left, no codes', async () => {
    const app = await launch('Login');
    await logIn(app, 'wrong');
    app.expectRoute('Login');
    expect(app.see('Mobile number or password is incorrect · 2 attempt(s) left')).toBe(true);
    expect(app.text()).not.toMatch(/401|INVALID|RATE_LIMITED/);
    // typing again clears the message
    await app.type('Password', 'secret1');
    expect(app.see('Mobile number or password is incorrect')).toBe(false);
    await app.unmount();
  });

  test('the server locks after 3 misses (429 RATE_LIMITED): retryAfterSec counts down, then Log in works', async () => {
    const app = await launch('Login');
    for (let i = 0; i < 3; i++) {
      expect(app.see('Too many login attempts')).toBe(false);
      await logIn(app, 'wrong');
    }
    expect(app.see('Too many login attempts')).toBe(true);
    expect(app.see('15:00')).toBe(true);

    await app.type('Password', fake.AGENT.password);
    await expect(app.press('Log in')).rejects.toThrow('disabled');

    await app.wait(1000);
    expect(app.see('14:59')).toBe(true);
    await app.wait(15 * 60 * 1000);
    expect(app.see('Too many login attempts')).toBe(false);
    fake.api().loginMisses = 0; // the server's own window has passed too
    await app.press('Log in');
    app.expectRoute('Home');
    await app.unmount();
  });

  test('no network: a plain message, still on Login', async () => {
    const app = await launch('Login');
    fake.api().failNext.set('POST /mobile/auth/login', 'network');
    await logIn(app, fake.AGENT.password);
    app.expectRoute('Login');
    expect(app.see('Could not reach LoanSetu')).toBe(true);
    await app.unmount();
  });

  test('first login asks for a new password (change-password with the changeToken), then opens Home', async () => {
    const app = await launch('Login');
    await logIn(app, fake.NEW_AGENT.password, fake.NEW_AGENT.mobile);
    app.expectRoute('Login');
    expect(app.see('Set a new password')).toBe(true);
    await app.type('At least 10 characters, letters and digits', 'MyOwnPass#1');
    await app.press('Save password');
    const change = fake.calls.find(c => c.path === '/mobile/auth/change-password')!;
    expect(change.auth).toBe('Bearer chg-1');
    expect(change.body).toEqual({ oldPassword: fake.NEW_AGENT.password, newPassword: 'MyOwnPass#1' });
    app.expectRoute('Home');
    await app.unmount();
  });

  test('the role from the server ("Field Officer") is the app role', async () => {
    const real = roleProvider.useRole;
    const seen: string[] = [];
    jest.spyOn(roleProvider, 'useRole').mockImplementation(() => {
      const r = real();
      return { ...r, setRole: next => { seen.push(next); r.setRole(next); } };
    });
    const app = await launch('Login');
    await logIn(app, fake.AGENT.password);
    expect(seen).toEqual(['FIELD_OFFICER']);
    jest.restoreAllMocks();
    await app.unmount();
  });

  test('Profile shows the agent from /mobile/me; Log out calls the API, clears the token and returns to Login', async () => {
    const app = await launch(R.PROFILE);
    expect(fake.calls.map(c => c.path)).toContain('/mobile/me');
    expect(app.see('Pinky Sharma')).toBe(true);
    expect(app.see('Field Officer · Lucknow Branch (LKO01)')).toBe(true);
    await app.press('Log out');
    expect(app.see('Log out?')).toBe(true); // custom confirm dialog
    app.expectRoute(R.PROFILE);
    await app.press('Log out', { exact: true });
    expect(fake.calls.map(c => c.path)).toContain('/mobile/auth/logout');
    expect(getAuthToken()).toBeNull();
    app.expectRoute('Login');
    await app.unmount();
  });
});

describe('flow: Loan journey guide', () => {
  test('Home "10 stages" opens the guide, back returns to Home', async () => {
    const app = await launch();
    await app.press('10 stages');
    app.expectRoute(R.JOURNEY_GUIDE);
    expect(app.see('Loan journey')).toBe(true);
    expect(app.see('10 stages · who does what')).toBe(true);
    await app.back();
    app.expectRoute('Home');
    await app.unmount();
  });

  test('More > "How the loan journey works" opens the guide', async () => {
    const app = await launch();
    await app.press('More');
    await app.press('How the loan journey works');
    app.expectRoute(R.JOURNEY_GUIDE);
    await app.unmount();
  });

  test('shows the hero numbers, legend and all 10 stages', async () => {
    const app = await launch(R.JOURNEY_GUIDE);
    expect(app.see('From first visit to last instalment')).toBe(true);
    expect(app.see('open items in 4 stages')).toBe(true); // one in onboarding, one payout with the officer, one with Operations, one loan to collect
    ['Field officer', 'Customer', 'Group', 'Credit team', 'Operations', 'Finance'].forEach(a => expect(app.see(a)).toBe(true));
    expect(app.see('Busiest: Customer onboarding · 1')).toBe(true);
    expect(app.see('Capture the customer, verify Aadhaar and photo, run the credit check.')).toBe(true);
    await app.unmount();
  });

  test.each([
    [1, 'Customer onboarding', R.NEW_CUSTOMER],
    [2, 'Loan application', 'Customers'],
    [3, 'Center formation', 'Centers'],
    [4, 'Group formation', 'Centers'],
    [5, 'Income assessment', 'Customers'],
    [6, 'Loan confirmation', 'Customers'],
    [7, 'Credit approval', 'Customers'],
    [8, 'Pre-disbursement', R.PAYOUTS],
    [9, 'Disbursement', R.PAYOUTS],
    [10, 'Repayment', 'Collect'],
  ])('stage %i card "%s" opens %s', async (_n, title, route) => {
    const app = await launch(R.JOURNEY_GUIDE);
    await app.press(title);
    app.expectRoute(route);
    await app.unmount();
  });

  test('stage 7 opens the applications that are with the credit team', async () => {
    const app = await launch(R.JOURNEY_GUIDE);
    await app.press('Credit approval');
    expect(fake.calls[fake.calls.length - 1].query).toContain('status=submitted');
    await app.unmount();
  });
});
