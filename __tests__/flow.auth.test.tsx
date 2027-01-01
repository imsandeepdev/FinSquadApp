import { App, fake, launch } from './helpers/flow';
import * as roleProvider from '../src/common/utils/provider/roleProvider';
import { MFI_ROUTES as R } from '../src/common/utils/const';
import { getAuthToken, loadPending } from '../src/reduxSaga/Config';
import { REMEMBERED_LOGIN } from '../src/reduxSaga/Helper/auth/authHelper';
import { store } from '../src/reduxSaga/Store';

jest.useFakeTimers();

const STAFF_ID = 'Staff ID, for example EMP0019';

/** Fills the form like a user and taps Log in; the fake API answers inside the tap. */
const logIn = async (app: App, password: string, staffId = fake.AGENT.staffId) => {
  await app.type(STAFF_ID, staffId);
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
    expect(login.body).toMatchObject({ staffId: fake.AGENT.staffId, deviceId: 'test-device-id', platform: 'ios' });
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

  test('the role is chosen from the bottom, Loan Agent by default: a role that is not the server\'s lets nobody in', async () => {
    const app = await launch('Login');
    expect(app.see('Logging in as')).toBe(true);
    await app.press('Loan Agent'); // the small role line over Log in
    expect(app.see('Choose your role')).toBe(true);
    await app.press('Branch Manager');
    await app.type(STAFF_ID, fake.AGENT.staffId);
    await app.type('Password', fake.AGENT.password);
    await app.press('Log in');
    app.expectRoute('Login');
    expect(app.see('This is not your role')).toBe(true);
    expect(app.see('EMP0019 is not a Branch Manager: this staff ID is a Field Officer. Choose the right role.')).toBe(true);
    expect(fake.calls.some(c => c.path === '/mobile/auth/logout')).toBe(true);
    await app.press('Branch Manager');
    await app.press('Customers, groups and collection'); // the Loan Agent row of the sheet
    await app.type('Password', fake.AGENT.password);
    await app.press('Log in');
    app.expectRoute('Home');
    await app.unmount();
  });

  test('Log in stays disabled until a Staff ID and a password are filled; the ID is sent in capitals', async () => {
    const app = await launch('Login');
    await expect(app.press('Log in')).rejects.toThrow('disabled');
    await app.type(STAFF_ID, 'em');
    await app.type('Password', fake.AGENT.password);
    await expect(app.press('Log in')).rejects.toThrow('disabled');
    await app.type(STAFF_ID, ' emp-0019 ');
    await app.press('Log in');
    expect(fake.calls.find(c => c.path === '/mobile/auth/login')!.body).toMatchObject({ staffId: 'EMP0019' });
    expect(fake.calls.find(c => c.path === '/mobile/auth/login')!.body).not.toHaveProperty('mobile');
    app.expectRoute('Home');
    await app.unmount();
  });

  test('wrong password shows the server message with the attempts left, no codes', async () => {
    const app = await launch('Login');
    await logIn(app, 'wrong');
    app.expectRoute('Login');
    expect(app.see('Staff ID or password is incorrect · 2 attempt(s) left')).toBe(true);
    expect(app.text()).not.toMatch(/401|INVALID|RATE_LIMITED/);
    // typing again clears the message
    await app.type('Password', 'secret1');
    expect(app.see('Staff ID or password is incorrect')).toBe(false);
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
    await logIn(app, fake.NEW_AGENT.password, fake.NEW_AGENT.staffId);
    app.expectRoute('Login');
    expect(app.see('Set a new password')).toBe(true);
    await app.type('At least 8 characters, letters and digits', 'MyOwnPass#1');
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
    expect(app.see('Staff ID EMP0019')).toBe(true);
    expect(app.see('Lucknow Branch · LKO01')).toBe(true);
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

describe('flow: welcome-back login (the phone remembers who logged in last)', () => {
  const PINKY = { staffId: fake.AGENT.staffId, name: 'Pinky Sharma', branch: 'Lucknow Branch', role: 'Field Officer' };

  test('a login is remembered on the phone: staff ID, name and branch, never the password', async () => {
    const app = await launch('Login');
    await logIn(app, fake.AGENT.password);
    app.expectRoute('Home');
    const kept = await loadPending(REMEMBERED_LOGIN);
    expect(kept).toEqual(PINKY);
    expect(JSON.stringify(kept)).not.toContain(fake.AGENT.password);
    await app.unmount();
  });

  test('her badge, only the password, "Start duty": the login goes with the remembered staff ID', async () => {
    const app = await launch('Login', undefined, { remembered: PINKY });
    expect(['Pinky Sharma', 'Field Officer', 'EMP0019', 'Lucknow Branch', 'Welcome back, Pinky'].every(t => app.see(t))).toBe(true);
    expect(app.see('Logging in as')).toBe(false); // the phone knows the role: it stands on the badge
    expect(app.tree.root.findAll(n => n.props.placeholder === STAFF_ID)).toHaveLength(0);
    expect(app.see('Register this phone')).toBe(false);
    await expect(app.press('Start duty')).rejects.toThrow('disabled');
    await app.type('Password', fake.AGENT.password);
    await app.press('Start duty');
    expect(fake.calls.find(c => c.path === '/mobile/auth/login')!.body).toMatchObject({ staffId: 'EMP0019', password: fake.AGENT.password });
    app.expectRoute('Home');
    await app.unmount();
  });

  test('a wrong password still shows the server message on the badge screen', async () => {
    const app = await launch('Login', undefined, { remembered: PINKY });
    await app.type('Password', 'wrong');
    await app.press('Start duty');
    app.expectRoute('Login');
    expect(app.see('Staff ID or password is incorrect · 2 attempt(s) left')).toBe(true);
    expect(app.see('Pinky Sharma')).toBe(true);
    await app.unmount();
  });

  test('"Not Pinky?" forgets her and brings the full login back, also the next time', async () => {
    const app = await launch('Login', undefined, { remembered: PINKY });
    await app.press('Not Pinky?');
    expect(app.see('Welcome back')).toBe(true);
    expect(app.see('Pinky Sharma')).toBe(false);
    expect(app.tree.root.findAll(n => n.props.placeholder === STAFF_ID).length).toBeGreaterThan(0);
    expect(app.see('Register this phone')).toBe(true);
    expect(await loadPending(REMEMBERED_LOGIN)).toBeNull();
    await app.type(STAFF_ID, 'EMP0020');
    expect(app.tree.root.findAll(n => n.props.placeholder === STAFF_ID).pop()!.props.value).toBe('EMP0020'); // her ID is not left in the field
    await app.unmount();
  });

  test('"Forgot password?" on the badge screen opens it with her staff ID', async () => {
    const app = await launch('Login', undefined, { remembered: PINKY });
    await app.press('Forgot password?');
    app.expectRoute('Register');
    expect(app.tree.root.findAll(n => n.props.placeholder === 'For example EMP0019').pop()!.props.value).toBe('EMP0019');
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

  test('shows the hero numbers (Home, 74), legend and all 10 stages', async () => {
    const app = await launch(R.JOURNEY_GUIDE);
    expect(app.see('From first visit to last installment')).toBe(true);
    expect(app.see('open items in 6 stages')).toBe(true); // the backend's sample: stages 1, 5, 6, 7, 8 and 10
    ['Field officer', 'Customer', 'Group', 'Credit team', 'Operations', 'Finance'].forEach(a => expect(app.see(a)).toBe(true));
    expect(app.see('Busiest: Customer onboarding · 13')).toBe(true);
    expect(app.see('Capture the customer, verify Aadhaar and photo, run the credit check.')).toBe(true);
    await app.unmount();
  });

  test.each([
    [1, 'Customer onboarding'],
    [2, 'Income assessment'],
    [3, 'Loan application'],
    [4, 'Center formation'],
    [5, 'Group formation'],
    [6, 'Loan confirmation'],
    [7, 'Credit approval'],
    [8, 'Pre-disbursement'],
    [9, 'Disbursement'],
    [10, 'Repayment'],
  ])('stage %i card "%s" opens the customers waiting in it', async (n, title) => {
    const app = await launch(R.JOURNEY_GUIDE);
    await app.press(title);
    app.expectRoute('Customers');
    expect([...fake.calls].reverse().find(c => c.path === '/mobile/customers')!.query).toContain(`stage=${n}`);
    await app.unmount();
  });
});
