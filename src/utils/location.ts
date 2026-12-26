/** One GPS fix for the APIs that need where the officer stands: create center (23), CGT session (34). */
import { PermissionsAndroid, Platform } from 'react-native';

export interface GpsFix {
  latitude: number;
  longitude: number;
  /** Metres; the center API refuses worse than ±100 m. */
  accuracy: number;
  /** Android reports a mock-location app; the server refuses it (MOCK_LOCATION). */
  mocked: boolean;
}

type GeolocationModule = {
  getCurrentPosition: (
    ok: (p: { coords: { latitude: number; longitude: number; accuracy: number }; mocked?: boolean }) => void,
    fail: (e: { code: number; message: string }) => void,
    opts?: { enableHighAccuracy?: boolean; timeout?: number; maximumAge?: number },
  ) => void;
  requestAuthorization?: (ok?: () => void, fail?: (e: unknown) => void) => void;
};

// Loaded lazily so the JS still starts when the native module is missing (app not rebuilt, web prototype, jest).
const geolocation = (): GeolocationModule | null => {
  try {
    const mod = require('@react-native-community/geolocation');
    return (mod?.default ?? mod) as GeolocationModule;
  } catch {
    return null;
  }
};

const askPermission = async () => {
  if (Platform.OS !== 'android') return true;
  const granted = await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION);
  return granted === PermissionsAndroid.RESULTS.GRANTED;
};

/** Resolves with a fresh fix or rejects with a message to show (permission off, GPS off, timeout). */
export const getLocation = async (): Promise<GpsFix> => {
  const geo = geolocation();
  if (!geo) throw new Error('Location is not available in this build. Update the app.');
  if (!(await askPermission())) throw new Error('Allow location to capture the GPS.');
  return new Promise<GpsFix>((resolve, reject) => {
    geo.getCurrentPosition(
      p => resolve({ latitude: p.coords.latitude, longitude: p.coords.longitude, accuracy: Math.round(p.coords.accuracy), mocked: !!p.mocked }),
      e => reject(new Error(e.code === 1 ? 'Allow location to capture the GPS.' : e.code === 3 ? 'GPS took too long. Step outside and try again.' : 'Turn on GPS and try again.')),
      { enableHighAccuracy: true, timeout: 20000, maximumAge: 10000 },
    );
  });
};

/** The spot for calls that take it as evidence only (11, 33, 38, 55, 57): after 6 seconds, or with the GPS off, the call goes without it.
 * A made-up place is sent as such (isMockLocation): the server refuses it. */
export const spotIfKnown = (): Promise<{ latitude?: number; longitude?: number; isMockLocation?: boolean }> =>
  new Promise(resolve => {
    const timer = setTimeout(() => resolve({}), 6000);
    getLocation()
      .then(({ latitude, longitude, mocked }) => resolve({ latitude, longitude, ...(mocked ? { isMockLocation: true } : {}) }), () => resolve({}))
      .finally(() => clearTimeout(timer));
  });
