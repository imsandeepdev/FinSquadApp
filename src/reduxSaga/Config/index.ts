/** API base URL, timeout, every endpoint of the agent API, and the saved login token. */
import { Platform } from 'react-native';

// iOS simulator reaches the laptop on localhost, the Android emulator on 10.0.2.2.
// On a real phone set DEVICE_HOST to the laptop's Wi-Fi IP, e.g. 'http://192.168.1.5:4000'.
const DEVICE_HOST: string | null = 'http://192.168.1.7:4000';
const DEV_HOST = DEVICE_HOST ?? (Platform.OS === 'android' ? 'http://10.0.2.2:4000' : 'http://localhost:4000');
// shortcut: release builds also use the test server until the API has an https production URL; set it here then
// (and drop the LAN host from android/app/src/release/res/xml/network_security_config.xml).
const PROD_HOST = 'http://192.168.1.7:4000';

export const BASE_URL = __DEV__ ? DEV_HOST : PROD_HOST;

export const API_TIMEOUT_MS = 30000;
/** Photo uploads (API 11 and 15) get longer on slow field networks. */
export const UPLOAD_TIMEOUT_MS = 60000;

/** Product sent to the consent texts API (number 6). */
export const CONSENT_PRODUCT = 'microfinance';

const customer = (id: number) => `/mobile/customers/${id}`;

export const ENDPOINTS = {
  // Auth (1, 2, logout, password change)
  LOGIN: '/mobile/auth/login',
  CHANGE_PASSWORD: '/mobile/auth/change-password',
  ME: '/mobile/me',
  LOGOUT: '/mobile/auth/logout',
  // Master data (3, 4, 6)
  LOOKUPS: '/mobile/lookups',
  PINCODE: (code: string) => `/mobile/pincodes/${encodeURIComponent(code)}`,
  CONSENT_TEXTS: '/mobile/consent-texts',
  // Customer list and file
  CUSTOMERS: '/mobile/customers',
  CUSTOMER: customer,
  // Onboarding (5, 7 to 16)
  OTP_SEND: (id: number) => `${customer(id)}/otp/send`,
  OTP_VERIFY: (id: number) => `${customer(id)}/otp/verify`,
  AADHAAR_OTP: (id: number) => `${customer(id)}/aadhaar/otp`,
  AADHAAR_VERIFY: (id: number) => `${customer(id)}/aadhaar/verify`,
  LIVE_PHOTO: (id: number) => `${customer(id)}/live-photo`,
  PERSONAL: (id: number) => `${customer(id)}/personal`,
  ADDRESS: (id: number) => `${customer(id)}/address`,
  KYC_IDS: (id: number) => `${customer(id)}/kyc-ids`,
  DOCUMENT: (id: number, type: string) => `${customer(id)}/documents/${type}`,
  DOCUMENT_FILE: (id: number, type: string) => `${customer(id)}/documents/${type}/file`,
  CREDIT_CHECK: (id: number) => `${customer(id)}/credit-check`,
} as const;

// ---- Login token: kept in memory for requests, persisted in the Keychain / Keystore (valid 30 days). ----

const KEYCHAIN_SERVICE = 'loansetu.agent.session';
type Keychain = typeof import('react-native-keychain');

// Loaded lazily so the JS still starts if the native module is missing (app not rebuilt, web prototype).
const keychain = (): Keychain | null => {
  try {
    return require('react-native-keychain') as Keychain;
  } catch {
    return null;
  }
};

let authToken: string | null = null;

export const getAuthToken = () => authToken;

/** Saves (or with null, clears) the token in memory and in secure storage. Storage failures never block the user. */
export const saveAuthToken = async (token: string | null) => {
  authToken = token;
  try {
    const kc = keychain();
    if (!kc) return;
    if (token) await kc.setGenericPassword('token', token, { service: KEYCHAIN_SERVICE });
    else await kc.resetGenericPassword({ service: KEYCHAIN_SERVICE });
  } catch {
    // Token still works for this session; the agent just logs in again next launch.
  }
};

/** Reads the saved token into memory on app start. */
export const loadAuthToken = async (): Promise<string | null> => {
  try {
    const saved = await keychain()?.getGenericPassword({ service: KEYCHAIN_SERVICE });
    authToken = saved ? saved.password : null;
  } catch {
    authToken = null;
  }
  return authToken;
};
