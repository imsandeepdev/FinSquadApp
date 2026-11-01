// "react-native" for the browser build: everything comes from react-native-web, except Platform, which
// answers "ios" so the app takes its iPhone code paths (bottom safe-area padding, shadows, iOS stack motion).
// Only the app and the navigation libraries see this object; react-native-web itself keeps its own.
import { Platform as WebPlatform } from 'react-native-web';

export * from 'react-native-web';

// There is no hardware back button in a browser: the screens' own Back controls do the work.
export const BackHandler = {
  exitApp: () => {},
  addEventListener: () => ({ remove: () => {} }),
  removeEventListener: () => {},
};

export const Platform = {
  ...WebPlatform,
  OS: 'ios',
  Version: '18.3',
  isPad: false,
  isTV: false,
  isTesting: false,
  constants: { reactNativeVersion: { major: 0, minor: 84, patch: 0 } },
  select: spec => ('ios' in spec ? spec.ios : 'native' in spec ? spec.native : spec.default),
};
