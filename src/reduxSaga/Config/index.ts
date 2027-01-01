/** API base URL, timeout, every endpoint of the agent API, and the saved login token. */
// import { Platform } from 'react-native';

// iOS simulator reaches the laptop on localhost, the Android emulator on 10.0.2.2.
// On a real phone set DEVICE_HOST to the laptop's Wi-Fi IP, e.g. 'http://192.168.1.5:4000'.
// const DEVICE_HOST: string | null = 'http://192.168.1.7:4000';
// const DEV_HOST = DEVICE_HOST ?? (Platform.OS === 'android' ? 'http://10.0.2.2:4000' : 'http://localhost:4000');
// shortcut: release builds also use the test server until the API has an https production URL; set it here then
// (and drop the LAN host from android/app/src/release/res/xml/network_security_config.xml).
// const PROD_HOST = 'http://192.168.1.7:4000';

// export const BASE_URL = __DEV__ ? DEV_HOST : PROD_HOST;

// shortcut: temporary ngrok tunnel for dev and release; the URL changes on each ngrok restart, restore the hosts above then.
// export const BASE_URL = 'https://ad68-2401-4900-1c82-f4df-f52a-773d-7161-7b61.ngrok-free.app';
export const BASE_URL = 'https://loansetu.tail8a9a57.ts.net';

// shortcut: the demo host answers 403 until this link sets its 30-day cookie; remove with the demo host (the link is a key: keep it out of public code).
export const DEMO_GATE_URL: string | null = `${BASE_URL}/_demo/FX163im5zGEKYBHO`;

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
  PUSH_TOKEN: '/mobile/auth/push-token',
  // This phone's registration (79 to 83) and a forgotten password (84 to 86)
  REGISTER_START: '/mobile/auth/register/start',
  REGISTER_OTP: '/mobile/auth/register/otp',
  REGISTER: '/mobile/auth/register',
  REGISTER_STATUS: '/mobile/auth/register/status',
  DEVICE_CHANGE: '/mobile/auth/device-change',
  FORGOT_START: '/mobile/auth/forgot-password/start',
  FORGOT_OTP: '/mobile/auth/forgot-password/otp',
  FORGOT: '/mobile/auth/forgot-password',
  // Master data (3, 4, 6)
  LOOKUPS: '/mobile/lookups',
  PINCODE: (code: string) => `/mobile/pincodes/${encodeURIComponent(code)}`,
  CONSENT_TEXTS: '/mobile/consent-texts',
  // Customer list and file
  CUSTOMERS: '/mobile/customers',
  CUSTOMER: customer,
  // A new customer starts with the Aadhaar, before there is a customer (89, 90)
  NEW_AADHAAR_OTP: '/mobile/aadhaar/otp',
  NEW_AADHAAR_VERIFY: '/mobile/aadhaar/verify',
  // Onboarding (5, 7 to 16)
  OTP_SEND: (id: number) => `${customer(id)}/otp/send`,
  OTP_VERIFY: (id: number) => `${customer(id)}/otp/verify`,
  AADHAAR_OTP: (id: number) => `${customer(id)}/aadhaar/otp`,
  AADHAAR_VERIFY: (id: number) => `${customer(id)}/aadhaar/verify`,
  LIVE_PHOTO: (id: number) => `${customer(id)}/live-photo`,
  PERSONAL: (id: number) => `${customer(id)}/personal`,
  ADDRESS: (id: number) => `${customer(id)}/address`,
  KYC_IDS: (id: number) => `${customer(id)}/kyc-ids`,
  DOCUMENT: (id: number, type: string) => `${customer(id)}/documents/${encodeURIComponent(type)}`,
  DOCUMENT_FILE: (id: number, type: string) => `${customer(id)}/documents/${encodeURIComponent(type)}/file`,
  CREDIT_CHECK: (id: number) => `${customer(id)}/credit-check`,
  // Income (17, 18) and loan application (19, 20)
  INCOME: (id: number) => `${customer(id)}/income`,
  APPLICATION: (id: number) => `${customer(id)}/application`,
  // Village center (21 to 26)
  VILLAGES: '/mobile/villages',
  CENTERS: '/mobile/centers',
  CENTER: (centerId: number) => `/mobile/centers/${centerId}`,
  CUSTOMER_CENTER: (id: number) => `${customer(id)}/center`,
  // Group (27 to 35)
  CENTER_GROUPS: (centerId: number) => `/mobile/centers/${centerId}/groups`,
  GROUP: (groupId: number) => `/mobile/groups/${groupId}`,
  GROUP_CANDIDATES: (groupId: number) => `/mobile/groups/${groupId}/candidates`,
  GROUP_MEMBERS: (groupId: number) => `/mobile/groups/${groupId}/members`,
  GROUP_MEMBER_REMOVE: (groupId: number, customerId: number) => `/mobile/groups/${groupId}/members/${customerId}/remove`,
  GROUP_PLEDGE: (groupId: number) => `/mobile/groups/${groupId}/pledge`,
  GROUP_CGT: (groupId: number) => `/mobile/groups/${groupId}/cgt`,
  GROUP_GRT_REQUEST: (groupId: number) => `/mobile/groups/${groupId}/grt-request`,
  // Loan confirmation (36 to 39)
  CONFIRMATION: (id: number) => `${customer(id)}/confirmation`,
  CONFIRMATION_OTP: (id: number) => `${customer(id)}/confirmation/otp`,
  CONFIRMATION_DECLINE: (id: number) => `${customer(id)}/confirmation/decline`,
  // After the approval: the customer's loans (40), co-applicant (41 to 46), payout papers (47 to 58)
  CUSTOMER_LOANS: (id: number) => `${customer(id)}/loans`,
  PRE_DISBURSEMENT: (id: number) => `${customer(id)}/pre-disbursement`,
  PRE_DISBURSEMENT_REFRESH: (id: number) => `${customer(id)}/pre-disbursement/refresh`,
  BANK_ACCOUNTS: (id: number) => `${customer(id)}/bank-accounts`,
  REPAYMENT_MODE: (id: number) => `${customer(id)}/repayment-mode`,
  AGREEMENT: (id: number) => `${customer(id)}/agreement`,
  AGREEMENT_RESEND: (id: number) => `${customer(id)}/agreement/resend`,
  MANDATE: (id: number) => `${customer(id)}/mandate`,
  MANDATE_RESEND: (id: number) => `${customer(id)}/mandate/resend`,
  CONDITION_EVIDENCE: (id: number, conditionId: number) => `${customer(id)}/conditions/${conditionId}/evidence`,
  CENTER_DECLARATION: (centerId: number) => `/mobile/centers/${centerId}/declaration`,
  PAYOUTS: '/mobile/payouts',
  // Collection (59 to 63) and cash in hand (64 to 66)
  COLLECTIONS: '/mobile/collections',
  LOAN: (loanId: number) => `/mobile/loans/${loanId}`,
  LOAN_PAYMENTS: (loanId: number) => `/mobile/loans/${loanId}/payments`,
  LOAN_RECEIPT: (loanId: number, receiptId: number) => `/mobile/loans/${loanId}/receipts/${receiptId}`,
  LOAN_STATEMENT: (loanId: number) => `/mobile/loans/${loanId}/statement`,
  CASH: '/mobile/cash',
  // The officer's own receipts and whose turn each one is (87)
  RECEIPTS: '/mobile/receipts',
  DEPOSITS: '/mobile/deposits',
  DEPOSIT_SLIP: (depositId: number) => `/mobile/deposits/${depositId}/slip`,
  // Pay-off (67, 68) and center meetings (69 to 72)
  LOAN_PAYOFF: (loanId: number) => `/mobile/loans/${loanId}/payoff`,
  MEETINGS: '/mobile/meetings',
  MEETING: (centerId: number) => `/mobile/meetings/${centerId}`,
  MEETING_ATTENDANCE: (centerId: number) => `/mobile/meetings/${centerId}/attendance`,
  MEETING_CLOSE: (centerId: number) => `/mobile/meetings/${centerId}/close`,
  // The center's last 12 meetings: who came, by group (88)
  MEETING_HISTORY: (centerId: number) => `/mobile/meetings/${centerId}/history`,
  // Overdue follow-up (73), Home (74) and repeat loan (75, 76)
  LOAN_FOLLOWUPS: (loanId: number) => `/mobile/loans/${loanId}/followups`,
  HOME: '/mobile/home',
  NOTIFICATIONS: '/mobile/notifications',
  NOTIFICATIONS_READ: '/mobile/notifications/read',
  LOAN_REPEAT: (loanId: number) => `/mobile/loans/${loanId}/repeat`,
  // The branch's part (BRANCH_APP_API.md, 30 Dec 2026): menu and phones (94 to 99)
  MENU: '/mobile/menu',
  PHONES: '/mobile/phones',
  PHONE_DECISION: (id: number) => `/mobile/phones/${id}/decision`,
  PHONE_REMOVE: (id: number) => `/mobile/phones/${id}/remove`,
  LOGIN_BLOCK: (userId: number) => `/mobile/phones/people/${userId}/block`,
  LOGIN_UNBLOCK: (userId: number) => `/mobile/phones/people/${userId}/unblock`,
  // Home, approvals, the bell (100 to 103)
  BRANCH_HOME: '/mobile/branch/home',
  BRANCH_APPROVALS: '/mobile/branch/approvals',
  BRANCH_NEWS: '/mobile/branch/news',
  BRANCH_NEWS_READ: '/mobile/branch/news/read',
  // One loan at credit (104 to 108)
  BRANCH_LOAN: (id: number) => `/mobile/branch/loans/${id}`,
  BRANCH_LOAN_APPROVE: (id: number) => `/mobile/branch/loans/${id}/approve`,
  BRANCH_LOAN_SEND_BACK: (id: number) => `/mobile/branch/loans/${id}/send-back`,
  BRANCH_LOAN_REJECT: (id: number) => `/mobile/branch/loans/${id}/reject`,
  BRANCH_LOAN_DOCUMENT: (id: number, docId: number) => `/mobile/branch/loans/${id}/documents/${docId}/review`,
  // The GRT (109, 110)
  GROUP_GRT_SCHEDULE: (groupId: number) => `/mobile/groups/${groupId}/grt/schedule`,
  GROUP_GRT: (groupId: number) => `/mobile/groups/${groupId}/grt`,
  // Payouts (111 to 120)
  BRANCH_PAYOUTS: '/mobile/branch/payouts',
  BRANCH_PAYOUT: (id: number) => `/mobile/branch/payouts/${id}`,
  BRANCH_PAYOUT_REQUEST: (id: number) => `/mobile/branch/payouts/${id}/request`,
  PAYOUT_REQUEST: (requestId: number, step: 'approve' | 'reject' | 'cancel' | 'refresh' | 'settlement' | 'settlement/confirm' | 'match') => `/mobile/branch/payout-requests/${requestId}/${step}`,
  BRANCH_PAYOUT_INSURANCE: (id: number) => `/mobile/branch/payouts/${id}/insurance`,
  BRANCH_CONDITION_FILE: (id: number, conditionId: number) => `/mobile/branch/payouts/${id}/conditions/${conditionId}/file`,
  BRANCH_CONDITION_ACCEPT: (id: number, conditionId: number) => `/mobile/branch/payouts/${id}/conditions/${conditionId}/accept`,
  BRANCH_CONDITION_WAIVE: (id: number, conditionId: number) => `/mobile/branch/payouts/${id}/conditions/${conditionId}/waive`,
  // Collections and cash (121 to 130)
  BRANCH_COLLECTIONS: '/mobile/branch/collections',
  BRANCH_MEMBERS: '/mobile/branch/collections/members',
  BRANCH_WEEK: '/mobile/branch/collections/week',
  BRANCH_CASH: '/mobile/branch/cash',
  BRANCH_DEPOSIT: (depositId: number) => `/mobile/branch/deposits/${depositId}`,
  BRANCH_DEPOSIT_CHECK: (depositId: number) => `/mobile/branch/deposits/${depositId}/check`,
  BRANCH_AUTOPAY: '/mobile/branch/autopay',
  BRANCH_AUTOPAY_SEND: (loanId: number) => `/mobile/branch/autopay/${loanId}`,
  BRANCH_AUTOPAY_REFRESH: (debitId: number) => `/mobile/branch/autopay/debits/${debitId}/refresh`,
  BRANCH_AUTOPAY_SETTLE: (debitId: number) => `/mobile/branch/autopay/debits/${debitId}/settle`,
  BRANCH_RECEIPT_REVERSE: (receiptId: number) => `/mobile/branch/receipts/${receiptId}/reverse`,
  // Files, business, team (131 to 138)
  BRANCH_FILES: '/mobile/branch/files',
  BRANCH_FILE_REMIND: (customerId: number) => `/mobile/branch/files/${customerId}/remind`,
  BRANCH_BUSINESS: '/mobile/branch/business',
  BRANCH_TEAM: '/mobile/branch/team',
  BRANCH_PERSON: (userId: number) => `/mobile/branch/team/${userId}`,
  BRANCH_PERSON_PRODUCTS: (userId: number) => `/mobile/branch/team/${userId}/products`,
  BRANCH_OPEN_WORK: (userId: number) => `/mobile/branch/team/${userId}/open-work`,
  BRANCH_HAND_OVER: (userId: number) => `/mobile/branch/team/${userId}/hand-over`,
  // Staff KYC (139 to 144), audit log (145), products (153)
  STAFF_KYC: (id: number) => `/mobile/branch/staff-kyc/${id}`,
  STAFF_KYC_DOCUMENTS: (id: number) => `/mobile/branch/staff-kyc/${id}/documents`,
  STAFF_KYC_FILE: (id: number, docId: number) => `/mobile/branch/staff-kyc/${id}/documents/${docId}/file`,
  STAFF_KYC_STEP: (id: number, step: 'approve' | 'reject') => `/mobile/branch/staff-kyc/${id}/${step}`,
  BRANCH_AUDIT: '/mobile/branch/audit',
  PRODUCTS: '/mobile/products',
  // Business leads (146 to 152)
  LEADS: '/mobile/business-leads',
  LEAD: (leadId: number) => `/mobile/business-leads/${leadId}`,
  LEAD_STEP: (leadId: number, step: 'log' | 'give' | 'reopen') => `/mobile/business-leads/${leadId}/${step}`,
  // Registers (154 to 156, 163 to 165), leave cover (166 to 168), a setup list of the panel (169)
  BRANCH_APPLICATIONS: '/mobile/branch/applications',
  BRANCH_CREDIT: '/mobile/branch/credit',
  BRANCH_GROUPS: '/mobile/branch/groups',
  BRANCH_MEETINGS: '/mobile/branch/meetings',
  BRANCH_DEPARTMENTS: '/mobile/branch/departments',
  STAFF_KYCS: '/mobile/branch/staff-kyc',
  LEAVE_COVERS: '/mobile/branch/leave-covers',
  LEAVE_COVER_CANCEL: (id: number) => `/mobile/branch/leave-covers/${id}/cancel`,
  BRANCH_LIST: (key: string) => `/mobile/branch/lists/${encodeURIComponent(key)}`,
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

// ---- A payment or deposit whose answer has not come yet. Kept through a logout, so it can be sent again with the same clientRef. ----

const pendingMemory = new Map<string, string>();
const pendingService = (key: string) => `loansetu.pending.${key}`;

/** Keeps (or with null, removes) an unanswered save. Throws when the phone cannot keep it: then nothing may be sent. */
export const keepPending = async (key: string, body: unknown | null) => {
  const kc = keychain();
  if (body === null) {
    pendingMemory.delete(key);
    await kc?.resetGenericPassword({ service: pendingService(key) });
    return;
  }
  const text = JSON.stringify(body);
  if (kc && !(await kc.setGenericPassword('pending', text, { service: pendingService(key) }))) throw new Error('Keychain refused');
  pendingMemory.set(key, text);
};

/** The unanswered save, or null. Throws when the storage cannot be read: "unknown" must not look like "none". */
export const loadPending = async <T>(key: string): Promise<T | null> => {
  const saved = await keychain()?.getGenericPassword({ service: pendingService(key) });
  const text = saved ? saved.password : pendingMemory.get(key);
  return text ? (JSON.parse(text) as T) : null;
};
