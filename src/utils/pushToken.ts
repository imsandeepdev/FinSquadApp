/** The phone's notification token (FCM) for PUT /mobile/auth/push-token. */
import { PermissionsAndroid, Platform } from 'react-native';

/**
 * Null when the app has no Firebase config (google-services.json / GoogleService-Info.plist), was not rebuilt, or runs in the web
 * prototype: the app then works without notifications. Loaded lazily for the same reason.
 */
const firebase = () => {
  try {
    const api = require('@react-native-firebase/messaging') as typeof import('@react-native-firebase/messaging');
    return { api, messaging: api.getMessaging() };
  } catch {
    return null;
  }
};

/** The current token, or null (no config, no Google Play services, no internet): the next login or app start asks again. */
export const getPushToken = async (): Promise<string | null> => {
  const fb = firebase();
  if (!fb) return null;
  try {
    // iOS needs its APNs registration first; Android answers at once.
    await fb.api.registerDeviceForRemoteMessages(fb.messaging);
    return (await fb.api.getToken(fb.messaging)) || null;
  } catch {
    return null;
  }
};

/** Calls back each time the phone gets a new token (reinstall, restore, routine change). */
export const onPushToken = (listener: (token: string) => void): (() => void) => {
  const fb = firebase();
  return fb ? fb.api.onTokenRefresh(fb.messaging, listener) : () => undefined;
};

/** Asks once whether notifications may be shown; the phone remembers the answer. The token works either way. */
export const askToNotify = async () => {
  const fb = firebase();
  if (!fb) return;
  try {
    if (Platform.OS === 'ios') await fb.api.requestPermission(fb.messaging);
    else if (Number(Platform.Version) >= 33) await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS);
  } catch {
    // Not asked: the app works the same.
  }
};
