/**
 * Staff ID login on an approved phone (25 Dec 2026): the login refusals of a phone that is not approved, this phone's
 * registration (79 to 82), moving from another phone (83), a forgotten password (84 to 86) and why a session was ended.
 */
import ReactTestRenderer from 'react-test-renderer';
import { App, fake, launch, settle } from './helpers/flow';
import { getAuthToken, keepPending, loadPending } from '../src/reduxSaga/Config';
import { PHONE_KNOWN, REGISTER_WAITING } from '../src/reduxSaga/Helper/auth/authHelper';

jest.useFakeTimers();

const STAFF_ID = 'Staff ID, for example EMP0019';
const NEW_PASSWORD = 'At least 8 characters, letters and digits';
const OWN_PASSWORD = 'MyOwnPass#12';

const act = (fn: () => unknown) => ReactTestRenderer.act(async () => { fn(); await settle(); });
const typeOtp = (app: App, value: string) =>
  act(() => app.tree.root.findAll(n => typeof n.type === 'string' && n.props.textContentType === 'oneTimeCode').pop()!.props.onChangeText(value));
const paths = () => fake.calls.map(c => c.path.replace('/mobile/auth/', ''));
const call = (path: string) => [...fake.calls].reverse().find(c => c.path === `/mobile/auth/${path}`)!;
const phone = (state: ReturnType<typeof fake.api>['phone']) => ({ setup: () => { fake.api().phone = state; } });

const logIn = async (app: App) => {
  await app.type(STAFF_ID, fake.AGENT.staffId);
  await app.type('Password', fake.AGENT.password);
  await app.press('Log in');
};

/** Both IDs, a password and the OTP: up to the screen after "Verify". */
const register = async (app: App, otp = fake.REGISTER_OTP) => {
  await app.type('For example EMP0019', fake.AGENT.staffId);
  await app.type('For example LKO01', 'lko01');
  await app.press('Continue');
  await app.type(NEW_PASSWORD, OWN_PASSWORD);
  await app.press('Send OTP');
  await typeOtp(app, otp);
  await app.press('Verify and send for approval');
};

beforeEach(() => keepPending(REGISTER_WAITING, null));

describe('login on a phone that is not approved', () => {
  test('NOT_REGISTERED: no token; "Register this phone" opens the registration with the Staff ID filled', async () => {
    const app = await launch('Login', undefined, phone('none'));
    await logIn(app);
    app.expectRoute('Login');
    expect(getAuthToken()).toBeNull();
    expect(app.see('This phone is not registered for you yet.')).toBe(true);
    await app.press('Register this phone');
    app.expectRoute('Register');
    expect(app.see('HR gave you a Staff ID and a Branch ID.')).toBe(true);
    await app.type('For example LKO01', 'LKO01');
    await app.press('Continue');
    expect(call('register/start').body).toMatchObject({ staffId: 'EMP0019', branchId: 'LKO01', deviceId: 'test-device-id', platform: 'ios' });
    await app.unmount();
  });

  test('DEVICE_PENDING opens the waiting screen with the Branch Manager; the app opens on it again after a restart', async () => {
    const app = await launch('Login', undefined, phone('pending'));
    await logIn(app);
    app.expectRoute('Register');
    expect(app.see('Waiting for your Branch Manager')).toBe(true);
    expect(app.see('Ramesh Kumar')).toBe(true);
    expect(app.see('Your Branch Manager · 9810000001')).toBe(true);
    await app.unmount();

    const again = await launch('Login', undefined, phone('pending'));
    again.expectRoute('Register');
    expect(again.see('Waiting for your Branch Manager')).toBe(true);
    await again.unmount();
  });

  test('"Back to login" from the waiting screen stays on Login, so another officer of this phone can log in; a restart opens waiting again', async () => {
    const app = await launch('Login', undefined, phone('pending'));
    await logIn(app);
    app.expectRoute('Register');
    await app.press('Back to login');
    app.expectRoute('Login');
    await app.wait(1000);
    app.expectRoute('Login'); // not sent back to the waiting screen
    fake.api().phone = 'approved'; // the other officer's phone state
    await logIn(app);
    app.expectRoute('Home');
    await app.unmount();

    const restarted = await launch('Login', undefined, phone('pending'));
    restarted.expectRoute('Register');
    await restarted.unmount();
  });

  test('DEVICE_REJECTED shows the reason and offers the registration again', async () => {
    const app = await launch('Login', undefined, phone('rejected'));
    await logIn(app);
    expect(app.see('Your Branch Manager did not approve this phone. Reason: Not the office phone')).toBe(true);
    await app.press('Register this phone');
    app.expectRoute('Register');
    await app.unmount();
  });

  test('AGENT_BLOCKED shows the reason, until when and the Branch Manager', async () => {
    const app = await launch('Login', undefined, phone('blocked'));
    await logIn(app);
    app.expectRoute('Login');
    expect(app.see('Reason: Cash not deposited. Until your branch opens it again. Branch Manager: Ramesh Kumar · 9810000001')).toBe(true);
    expect(app.text()).not.toMatch(/AGENT_BLOCKED|403/);
    await app.unmount();
  });

  test('DEVICE_OTHER asks first; "Continue on this phone" sends the changeToken (83) and opens the registration', async () => {
    const app = await launch('Login', undefined, phone('other'));
    await logIn(app);
    expect(app.see('You are logged in on another phone')).toBe(true);
    expect(app.see('Redmi Note 12')).toBe(true);
    expect(app.see('not sent yet stays on that phone')).toBe(true);
    expect(paths()).not.toContain('device-change');
    await app.press('Continue on this phone');
    expect(call('device-change').auth).toBe('Bearer dev-1');
    app.expectRoute('Register');
    await app.unmount();
  });
});

describe('registering this phone (79 to 82)', () => {
  test('IDs, password, OTP, then waiting; the Branch Manager approves and the agent logs in', async () => {
    const app = await launch('Register', undefined, phone('none'));
    await app.type('For example EMP0019', 'emp0019');
    await expect(app.press('Continue')).rejects.toThrow('disabled'); // the branch ID is needed too
    await app.type('For example LKO01', 'lko01');
    await app.press('Continue');
    // The record HR has, with the mobile masked
    expect(app.see('Pinky Sharma')).toBe(true);
    expect(app.see('XXXXXX0018')).toBe(true);
    expect(app.see(fake.AGENT.mobile)).toBe(false);

    await app.type(NEW_PASSWORD, OWN_PASSWORD);
    await app.press('Send OTP');
    expect(call('register/otp')).toMatchObject({ auth: 'Bearer reg-1', body: { password: OWN_PASSWORD } });
    expect(app.see('Enter the OTP')).toBe(true);
    expect(app.see('Sent to XXXXXX0018.')).toBe(true);
    await expect(app.press('Send again in 0:30')).rejects.toThrow('disabled');

    await typeOtp(app, fake.REGISTER_OTP);
    await app.press('Verify and send for approval');
    expect(call('register')).toMatchObject({ auth: 'Bearer reg-1', body: { otp: fake.REGISTER_OTP, password: OWN_PASSWORD, platform: 'ios' } });
    expect(call('register').body).not.toHaveProperty('deviceId');
    expect(app.see('Waiting for your Branch Manager')).toBe(true);
    // Kept for a restart: who waits, never the password or the OTP
    const kept = JSON.stringify(await loadPending(REGISTER_WAITING));
    expect(kept).toContain('EMP0019');
    expect(kept).not.toContain(OWN_PASSWORD);
    expect(kept).not.toContain(fake.REGISTER_OTP);

    // 82 is asked every 20 seconds
    const asked = () => paths().filter(p => p === 'register/status').length;
    const before = asked();
    await app.wait(20000);
    expect(asked()).toBe(before + 1);
    app.expectRoute('Register');

    fake.api().phone = 'approved';
    await app.press('Check now');
    app.expectRoute('Login');
    expect(await loadPending(REGISTER_WAITING)).toBeNull();
    await logIn(app);
    app.expectRoute('Home');
    await app.unmount();
  });

  test('a wrong OTP empties the boxes and shows the tries left; sending again waits for the timer', async () => {
    const app = await launch('Register', undefined, phone('none'));
    await register(app, '000000');
    expect(app.see('That OTP is not correct · 2 tries left')).toBe(true);
    await expect(app.press('Verify and send for approval')).rejects.toThrow('disabled');
    for (let i = 0; i < 31; i++) await app.wait(1000); // the timer counts second by second
    await app.press('Send OTP again');
    expect(paths().filter(p => p === 'register/otp')).toHaveLength(2);
    await app.unmount();
  });

  test('IDs that do not belong together (STAFF_NOT_FOUND) stay on step 1 with the message', async () => {
    const app = await launch('Register', undefined, phone('none'));
    await app.type('For example EMP0019', 'EMP0019');
    await app.type('For example LKO01', 'DEL02');
    await app.press('Continue');
    expect(app.see('We could not find this Staff ID in this branch.')).toBe(true);
    expect(app.see('HR gave you a Staff ID and a Branch ID.')).toBe(true);
    await app.unmount();
  });

  test('ALREADY_REGISTERED offers the login', async () => {
    const app = await launch('Register');
    await app.type('For example EMP0019', 'EMP0019');
    await app.type('For example LKO01', 'LKO01');
    await app.press('Continue');
    expect(app.see('Already registered')).toBe(true);
    await app.press('Log in');
    app.expectRoute('Login');
    await app.unmount();
  });

  test('a weak password (WEAK_PASSWORD) is shown under the password, and no OTP step opens', async () => {
    const app = await launch('Register', undefined, phone('none'));
    await app.type('For example EMP0019', 'EMP0019');
    await app.type('For example LKO01', 'LKO01');
    await app.press('Continue');
    fake.api().failNext.set('POST /mobile/auth/register/otp', [400, { error: 'Too easy to guess', code: 'WEAK_PASSWORD', fields: { password: 'Do not use your own name' } }]);
    await app.type(NEW_PASSWORD, 'PinkySharma1');
    await app.press('Send OTP');
    expect(app.see('Do not use your own name')).toBe(true);
    expect(app.see('You log in with it on this phone.')).toBe(true);
    await app.unmount();
  });

  test('after 15 minutes (401 TOKEN_INVALID) the agent starts again at the IDs, and is not thrown to Login', async () => {
    const app = await launch('Register', undefined, phone('none'));
    await app.type('For example EMP0019', 'EMP0019');
    await app.type('For example LKO01', 'LKO01');
    await app.press('Continue');
    fake.api().registerTokens.clear();
    await app.type(NEW_PASSWORD, OWN_PASSWORD);
    await app.press('Send OTP');
    app.expectRoute('Register');
    expect(app.see('That took more than 15 minutes. Please start again.')).toBe(true);
    expect(app.see('HR gave you a Staff ID and a Branch ID.')).toBe(true);
    await app.unmount();
  });

  test('a rejected request leaves the waiting screen with the reason', async () => {
    const app = await launch('Register', undefined, phone('none'));
    await register(app);
    fake.api().phone = 'rejected';
    await app.press('Check now');
    expect(app.see('Your Branch Manager did not approve this phone. Reason: Not the office phone')).toBe(true);
    expect(app.see('HR gave you a Staff ID and a Branch ID.')).toBe(true);
    expect(await loadPending(REGISTER_WAITING)).toBeNull();
    await app.unmount();
  });
});

describe('forgot password (84 to 86)', () => {
  test('Staff ID, new password, OTP: back on Login, and no branch ID or approval is asked', async () => {
    const app = await launch('Login');
    await app.press('Forgot password?');
    app.expectRoute('Register');
    expect(app.see('Branch ID')).toBe(false);
    await app.type('For example EMP0019', 'EMP0019');
    await app.press('Continue');
    expect(call('forgot-password/start').body).toEqual({ staffId: 'EMP0019', deviceId: 'test-device-id' });
    await app.type(NEW_PASSWORD, OWN_PASSWORD);
    await app.press('Send OTP');
    expect(call('forgot-password/otp').auth).toBe('Bearer reg-1');
    await typeOtp(app, fake.REGISTER_OTP);
    await app.press('Save password');
    expect(call('forgot-password').body).toEqual({ otp: fake.REGISTER_OTP, password: OWN_PASSWORD });
    app.expectRoute('Login');
    expect(await loadPending(REGISTER_WAITING)).toBeNull();
    await app.unmount();
  });

  test('on another phone (NOT_THIS_PHONE) the agent is sent to HR', async () => {
    const app = await launch('Register', { mode: 'forgot' }, phone('none'));
    await app.type('For example EMP0019', 'EMP0019');
    await app.press('Continue');
    expect(app.see('A password can be changed only on your approved phone. Ask HR to reset your password.')).toBe(true);
    await app.unmount();
  });
});

describe('a session ended from outside (401 on a call with the token)', () => {
  test.each([
    ['DEVICE_CHANGED', 'You logged in on another phone.'],
    ['PHONE_REMOVED', 'Your branch removed this phone.'],
    ['AGENT_BLOCKED', 'Your branch stopped your login.'],
  ])('%s: Login shows the server sentence until the agent logs in', async (code, error) => {
    const app = await launch('Splash', undefined, { savedToken: true, setup: () => fake.api().failNext.set('GET /mobile/me', [401, { error, code }]) });
    app.expectRoute('Login');
    expect(getAuthToken()).toBeNull();
    expect(app.see('You were logged out')).toBe(true);
    expect(app.see(error)).toBe(true);
    await logIn(app);
    app.expectRoute('Home');
    expect(require('../src/reduxSaga/Store').store.getState().auth.logoutReason).toBeNull();
    await app.unmount();
  });

  test('an ordinary expired token shows no such card', async () => {
    const app = await launch('Splash', undefined, { savedToken: true, setup: () => fake.api().failNext.set('GET /mobile/me', [401, { error: 'invalid or expired token', code: 'TOKEN_INVALID' }]) });
    app.expectRoute('Login');
    expect(app.see('You were logged out')).toBe(false);
    await app.unmount();
  });
});

describe('which screen the app opens on', () => {
  const known = () => loadPending(PHONE_KNOWN);

  test('the very first time on a phone: Register this phone; "Already registered? Log in" goes to Login, and from then on the app opens on Login', async () => {
    const first = await launch('Splash', undefined, { firstOpen: true });
    first.expectRoute('Register');
    expect(first.see('HR gave you a Staff ID and a Branch ID.')).toBe(true);
    expect(await known()).toBeNull(); // only looking at the screen changes nothing
    await first.press('Already registered? Log in');
    first.expectRoute('Login');
    expect(await known()).toBe(true);
    await first.unmount();
  });

  test('opened, closed without doing anything: Register again the next time', async () => {
    const first = await launch('Splash', undefined, { firstOpen: true });
    first.expectRoute('Register');
    await first.unmount();
    expect(await known()).toBeNull();
  });

  test('after registering (waiting for approval) and after a login the phone is known: the next opening is Login', async () => {
    const app = await launch('Splash', undefined, { firstOpen: true, ...phone('none') });
    await register(app);
    expect(app.see('Waiting for your Branch Manager')).toBe(true);
    expect(await known()).toBe(true);
    await app.unmount();

    await keepPending(REGISTER_WAITING, null);
    await keepPending(PHONE_KNOWN, null);
    const login = await launch('Login');
    await keepPending(PHONE_KNOWN, null);
    await logIn(login);
    login.expectRoute('Home');
    expect(await known()).toBe(true);
    await login.unmount();
  });

  test('a phone with a saved login from before this rule goes to Home and is known from then on', async () => {
    const app = await launch('Splash', undefined, { firstOpen: true, savedToken: true });
    app.expectRoute('Home');
    expect(await known()).toBe(true);
    await app.unmount();
  });
});
