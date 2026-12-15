/* eslint-env jest */
import 'react-native-gesture-handler/jestSetup';

jest.mock('react-native-safe-area-context', () =>
  require('react-native-safe-area-context/jest/mock').default,
);
jest.mock('react-native-navigation-bar-color', () => ({ showNavigationBar: jest.fn() }));
jest.mock('react-native-linear-gradient', () => 'LinearGradient');
// The picker needs the native module: both entry points answer with one photo.
jest.mock('react-native-image-picker', () => {
  const pick = (_options, callback) => callback({ assets: [{ uri: 'file:///mock/photo.jpg' }] });
  return { launchCamera: jest.fn(pick), launchImageLibrary: jest.fn(pick) };
});

jest.mock('react-native-device-info', () => {
  const api = {
    getDeviceName: jest.fn(() => Promise.resolve('Test Phone')),
    getModel: jest.fn(() => 'Test Model'),
    getSystemName: jest.fn(() => 'iOS'),
    getSystemVersion: jest.fn(() => '18.3'),
    getVersion: jest.fn(() => '2.4.0'),
    getBuildNumber: jest.fn(() => '42'),
    getUniqueId: jest.fn(() => Promise.resolve('test-device-id')),
  };
  return { __esModule: true, default: api, ...api };
});

// Secure token storage: an in-memory keychain.
jest.mock('react-native-keychain', () => {
  let saved = null;
  return {
    setGenericPassword: jest.fn(async (username, password) => {
      saved = { username, password };
      return { service: 'test', storage: 'test' };
    }),
    getGenericPassword: jest.fn(async () => saved || false),
    resetGenericPassword: jest.fn(async () => {
      saved = null;
      return true;
    }),
  };
});
