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

// The document picker answers with one PDF.
jest.mock('@react-native-documents/picker', () => ({
  pick: jest.fn(async () => [{ uri: 'file:///mock/passbook.pdf', name: 'passbook.pdf', type: 'application/pdf', size: 120000, hasRequestedType: true, error: null, nativeType: 'application/pdf', isVirtual: false, convertibleToMimeTypes: null }]),
  types: { pdf: 'application/pdf' },
  errorCodes: { OPERATION_CANCELED: 'OPERATION_CANCELED' },
  isErrorWithCode: e => !!e && typeof e.code === 'string',
}));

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

// The in-app page (eSign, Autopay) is native: a plain host element stands in, so tests can read its `source`.
jest.mock('react-native-webview', () => ({ WebView: 'WebView' }));

// Secure token storage: an in-memory keychain, one entry per service like the real one.
jest.mock('react-native-keychain', () => {
  const saved = new Map();
  return {
    setGenericPassword: jest.fn(async (username, password, { service } = {}) => {
      saved.set(service, { username, password });
      return { service, storage: 'test' };
    }),
    getGenericPassword: jest.fn(async ({ service } = {}) => saved.get(service) || false),
    resetGenericPassword: jest.fn(async ({ service } = {}) => saved.delete(service)),
  };
});

// Opening receipts and statements is native: keep the calls so tests can look at them.
jest.mock('react-native-blob-util', () => ({
  __esModule: true,
  default: {
    fs: { dirs: { CacheDir: '/cache' }, unlink: jest.fn(async () => undefined), mkdir: jest.fn(async () => true), writeFile: jest.fn(async () => 1) },
    ios: { previewDocument: jest.fn(async () => undefined) },
    android: { actionViewIntent: jest.fn(async () => undefined) },
    MediaCollection: { copyToMediaStore: jest.fn(async () => 'content://saved') },
  },
}));

// The signature pad's PNG export is native (Svg.toDataURL -> RNSVGSvgViewModule): answer with a small fixed PNG body.
const mockSvgViewModule = () => ({
  __esModule: true,
  default: { toDataURL: (_handle, _options, callback) => callback(`iVBORw0KGgo${'A'.repeat(400)}`) },
});
jest.mock('./node_modules/react-native-svg/src/fabric/NativeSvgViewModule', () => mockSvgViewModule());
jest.mock('./node_modules/react-native-svg/lib/commonjs/fabric/NativeSvgViewModule.js', () => mockSvgViewModule());

// The dialer, browser and SMS links: the real Linking answers a promise, the jest one does not.
jest.spyOn(require('react-native').Linking, 'openURL').mockImplementation(async () => true);

// Notifications: without a Firebase config the real package throws here too; the push tests give it one.
jest.mock('@react-native-firebase/messaging', () => ({
  getMessaging: jest.fn(() => {
    throw new Error("No Firebase App '[DEFAULT]' has been created");
  }),
  registerDeviceForRemoteMessages: jest.fn(async () => undefined),
  getToken: jest.fn(async () => 'fcm-token-1'),
  onTokenRefresh: jest.fn(() => () => undefined),
  requestPermission: jest.fn(async () => 1),
}));

// GPS (center 23, CGT 34): a fix near the fake center, ±8 m.
jest.mock('@react-native-community/geolocation', () => ({
  getCurrentPosition: jest.fn(ok => ok({ coords: { latitude: 26.8512, longitude: 80.9496, accuracy: 8 }, mocked: false })),
  requestAuthorization: jest.fn(),
}), { virtual: true });

// Read aloud: the phone's voice reads to the end at once.
require('react-native').NativeModules.Speech = { speak: jest.fn(() => Promise.resolve(true)), stop: jest.fn() };
