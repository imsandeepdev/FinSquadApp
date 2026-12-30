/**
 * PUT /mobile/auth/push-token: this login's session gets the phone's notification token after a login, at an app start with a saved
 * login, and each time the phone changes it. Never while logged out, and the app works the same without a Firebase config.
 */
import ReactTestRenderer from 'react-test-renderer';
import { Platform, PermissionsAndroid } from 'react-native';
import { fake, launch, settle } from './helpers/flow';
import { authRequests } from '../src/reduxSaga/Slice/auth/authSlice';
import { store } from '../src/reduxSaga/Store';

jest.useFakeTimers();

const act = (fn: () => unknown) => ReactTestRenderer.act(async () => { fn(); await settle(); });
const fcm = require('@react-native-firebase/messaging');
const sent = () => fake.calls.filter(c => c.path === '/mobile/auth/push-token');
const login = () => act(() => store.dispatch(authRequests.login(fake.AGENT)));
const withConfig = () => fcm.getMessaging.mockImplementation(() => ({}));
const noConfig = fcm.getMessaging.getMockImplementation();

afterEach(() => {
  fcm.getMessaging.mockImplementation(noConfig);
  jest.clearAllMocks();
});

test('after a login the token goes to this session, then the phone asks about notifications', async () => {
  withConfig();
  const app = await launch('Login');
  expect(sent()).toHaveLength(0);
  await login();
  expect(sent()).toHaveLength(1);
  expect(sent()[0]).toEqual(expect.objectContaining({ method: 'PUT', body: { pushToken: 'fcm-token-1' }, auth: expect.stringMatching(/^Bearer ./) }));
  expect(fcm.registerDeviceForRemoteMessages).toHaveBeenCalledTimes(1);
  expect(fcm.requestPermission).toHaveBeenCalledTimes(1);
  await app.unmount();
});

test('an app start with a saved login sends it again', async () => {
  withConfig();
  const app = await launch('Splash', undefined, { savedToken: true });
  expect(sent()).toHaveLength(1);
  await app.unmount();
});

test('a token that arrives after the logout is not sent', async () => {
  withConfig();
  let answer!: (token: string) => void;
  fcm.getToken.mockImplementationOnce(() => new Promise(ok => { answer = ok; }));
  const app = await launch('Login');
  await login();
  await act(() => store.dispatch(authRequests.logout()));
  await act(() => answer('late-token'));
  expect(sent()).toHaveLength(0);
  expect(app.see('Log in')).toBe(true);
  await app.unmount();
});

test('no token, no Firebase config or a refused call: the login works the same, nothing is shown', async () => {
  for (const setup of [
    () => noConfig,
    () => { withConfig(); fcm.getToken.mockRejectedValueOnce(new Error('SERVICE_NOT_AVAILABLE')); },
    () => { withConfig(); fcm.registerDeviceForRemoteMessages.mockRejectedValueOnce(new Error('no APNs')); },
  ]) {
    setup();
    const app = await launch('Login');
    await login();
    expect(store.getState().auth.user?.id).toBe(fake.USER.id);
    expect(sent()).toHaveLength(0);
    await app.unmount();
  }
  const refused = await launch('Login', undefined, { setup: () => fake.api().failNext.set('PUT /mobile/auth/push-token', [400, { error: 'no device session', code: 'VALIDATION' }]) });
  await login();
  expect(sent()).toHaveLength(1);
  expect(store.getState().auth.user?.id).toBe(fake.USER.id);
  expect(refused.see('no device session')).toBe(false);
  await refused.unmount();
});

// The store listens for new tokens from its start, so this test starts an own store with a Firebase config.
test('a new token from the phone is sent while logged in, and not after the logout', async () => {
  withConfig();
  let fresh!: typeof import('../src/reduxSaga/Store');
  let slice!: typeof import('../src/reduxSaga/Slice/auth/authSlice');
  let changed!: (token: string) => void;
  jest.isolateModules(() => {
    const api = require('@react-native-firebase/messaging');
    api.getMessaging.mockImplementation(() => ({}));
    api.onTokenRefresh.mockImplementation((_m: unknown, listener: (token: string) => void) => {
      changed = listener;
      return () => undefined;
    });
    slice = require('../src/reduxSaga/Slice/auth/authSlice');
    fresh = require('../src/reduxSaga/Store');
  });
  fake.reset();
  fake.install();
  const run = async (action: any) => { fresh.store.dispatch(action); await settle(); };
  changed('before-login');
  await settle();
  expect(sent()).toHaveLength(0);
  await run(slice.authRequests.login(fake.AGENT));
  changed('rotated-token');
  await settle();
  expect(sent().map(c => c.body.pushToken)).toEqual(['fcm-token-1', 'rotated-token']);
  await run(slice.authRequests.logout());
  changed('after-logout');
  await settle();
  expect(sent()).toHaveLength(2);
});

test('Android 13 and later ask with the system permission, older ones do not need it', async () => {
  const { askToNotify } = require('../src/common/utils/pushToken');
  withConfig();
  const [os, version] = [Platform.OS, Platform.Version];
  const request = jest.spyOn(PermissionsAndroid, 'request').mockResolvedValue('granted' as any);
  const set = (o: string, v: unknown) => {
    Object.defineProperty(Platform, 'OS', { value: o, configurable: true });
    Object.defineProperty(Platform, 'Version', { value: v, configurable: true });
  };
  set('android', 32);
  await askToNotify();
  expect(request).not.toHaveBeenCalled();
  set('android', 33);
  await askToNotify();
  expect(request).toHaveBeenCalledWith('android.permission.POST_NOTIFICATIONS');
  set(os, version);
  request.mockRestore();
});
