import { useEffect, useState } from 'react';
import { Platform } from 'react-native';

export interface DeviceDetails {
  /** What the phone is called: the owner's name for it, else the model ("Redmi 13C"). */
  name: string;
  model: string;
  /** "iOS 18.3" / "Android 14". */
  os: string;
  appVersion: string;
  build: string;
}

type Info = typeof import('react-native-device-info').default;

// Loaded lazily: if the app was not rebuilt after adding the native module, JS still starts
// and the Login screen falls back to generic text instead of crashing at import time.
const load = (): Info | null => {
  try {
    return require('react-native-device-info').default as Info;
  } catch {
    return null;
  }
};

const safe = <T,>(fn: () => T, fallback: T): T => {
  try {
    return fn() ?? fallback;
  } catch {
    return fallback;
  }
};

// iOS 16+ hides the owner's name and returns just the family name.
const GENERIC_NAME = /^(iphone|ipad|ipod touch|android|unknown)$/i;

const read = (): DeviceDetails => {
  const info = load();
  const model = safe(() => info!.getModel(), Platform.OS === 'ios' ? 'iPhone' : 'Android phone');
  const system = safe(() => info!.getSystemName(), Platform.OS === 'ios' ? 'iOS' : 'Android');
  const version = safe(() => info!.getSystemVersion(), String(Platform.Version));
  return {
    name: model,
    model,
    os: `${system} ${version}`,
    appVersion: safe(() => info!.getVersion(), '1.0.0'),
    build: safe(() => info!.getBuildNumber(), '1'),
  };
};

/** Details of the phone the app is running on (react-native-device-info), for the session card. */
export const useDevice = (): DeviceDetails => {
  const [device, setDevice] = useState<DeviceDetails>(read);

  useEffect(() => {
    let alive = true;
    const info = load();
    if (!info) {
      return;
    }
    Promise.resolve(info.getDeviceName())
      .then(name => {
        if (alive && name && !GENERIC_NAME.test(name.trim())) {
          setDevice(d => ({ ...d, name: name.trim() }));
        }
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);

  return device;
};
