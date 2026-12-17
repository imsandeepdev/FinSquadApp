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

// The signature pad's PNG export is native (Svg.toDataURL -> RNSVGSvgViewModule): answer with a small fixed PNG body.
const mockSvgViewModule = () => ({
  __esModule: true,
  default: { toDataURL: (_handle, _options, callback) => callback(`iVBORw0KGgo${'A'.repeat(400)}`) },
});
jest.mock('./node_modules/react-native-svg/src/fabric/NativeSvgViewModule', () => mockSvgViewModule());
jest.mock('./node_modules/react-native-svg/lib/commonjs/fabric/NativeSvgViewModule', () => mockSvgViewModule());

// GPS (center 23, CGT 34): a fix near the fake center, ±8 m.
jest.mock('@react-native-community/geolocation', () => ({
  getCurrentPosition: jest.fn(ok => ok({ coords: { latitude: 26.8512, longitude: 80.9496, accuracy: 8 }, mocked: false })),
  requestAuthorization: jest.fn(),
}), { virtual: true });
