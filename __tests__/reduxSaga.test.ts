import { BASE_URL, getAuthToken, loadAuthToken, saveAuthToken } from '../src/reduxSaga/Config';
import { loginErrorText, roleFromUser } from '../src/reduxSaga/Helper/auth/authHelper';
import { consentsToSend, toDropdownOptions } from '../src/reduxSaga/Helper/master/masterHelper';
import { isWrongOtp, routeForError, routeForScreen, toUploadFile } from '../src/reduxSaga/Helper/onboarding/onboardingHelper';
import { apiRequest } from '../src/reduxSaga/Request/common/apiRequest';
import { authRequests, sessionCleared } from '../src/reduxSaga/Slice/auth/authSlice';
import { customersRequests } from '../src/reduxSaga/Slice/customers/customersSlice';
import { masterRequests } from '../src/reduxSaga/Slice/master/masterSlice';
import { onboardingRequests } from '../src/reduxSaga/Slice/onboarding/onboardingSlice';
import { store } from '../src/reduxSaga/Store';
import { ApiError } from '../src/reduxSaga/TypeRequest/common/apiTypes';
import { CustomerFile } from '../src/reduxSaga/TypeRequest/onboarding';

// ---------- fake server ----------
type Handler = (init: RequestInit) => [number, unknown];
let routes: Record<string, Handler> = {};
const calls: { method: string; path: string; init: RequestInit }[] = [];

const fetchMock = jest.fn(async (url: string, init: RequestInit) => {
  const path = url.replace(BASE_URL, '');
  const method = init.method ?? 'GET';
  calls.push({ method, path, init });
  const handler = routes[`${method} ${path}`];
  if (!handler) throw new TypeError('Network request failed');
  const [status, body] = handler(init);
  return { ok: status >= 200 && status < 300, status, text: async () => (body === undefined ? '' : JSON.stringify(body)) };
});
(globalThis as any).fetch = fetchMock;

const flush = async () => {
  for (let i = 0; i < 20; i++) await new Promise<void>(r => setTimeout(r, 0));
};
const headers = (i: number) => calls[i].init.headers as Record<string, string>;
const jsonBody = (i: number) => JSON.parse(calls[i].init.body as string);

const file = (id: number, extra: Partial<CustomerFile> = {}) =>
  ({
    customer: { id, customerNo: `CUS-${id}`, name: 'Sunita Devi', locked: { mobile: false, nameAndDob: false, ids: false } },
    steps: [],
    doneCount: 1,
    totalSteps: 6,
    progress: '1 of 6',
    nextAction: { step: 'consent', screen: 'CONSENT', text: '', hint: '' },
    documents: [],
    creditCheck: null,
    ...extra,
  }) as unknown as CustomerFile;

const user = { id: 19, name: 'Pinky Sharma', role: 'Field Officer', permissions: [] };

beforeEach(async () => {
  routes = {};
  calls.length = 0;
  await saveAuthToken(null);
  store.dispatch(sessionCleared());
});

// ---------- common request ----------
describe('apiRequest', () => {
  it('dates in the server’s sentences are shown as DD/MM/YYYY; date fields stay as they are', async () => {
    const body = { date: '2026-12-30', at: '2026-12-20T15:40:31.035Z', text: 'first instalment is due on 2026-12-30', no: 'APP-26-00002 x' };
    routes['GET /x'] = () => [200, body];
    expect(await apiRequest({ url: '/x' })).toEqual({ ...body, text: 'first instalment is due on 30/12/2026' });
  });

  it('adds base URL, query params and the saved token', async () => {
    await saveAuthToken('abc');
    routes['GET /mobile/customers?segment=applications&q=a%20b'] = () => [200, { items: [] }];
    await apiRequest({ url: '/mobile/customers', params: { segment: 'applications', q: 'a b', before: undefined } });
    expect(headers(0).Authorization).toBe('Bearer abc');
    expect(headers(0)['Content-Type']).toBe('application/json');
  });

  it('reads the documented error shape { error, code, fields }', async () => {
    routes['POST /x'] = () => [400, { error: 'A mobile number starts with 6, 7, 8 or 9', code: 'VALIDATION', fields: { mobile: 'bad' } }];
    await expect(apiRequest({ url: '/x', method: 'POST', body: {} })).rejects.toMatchObject({
      status: 400,
      code: 'VALIDATION',
      message: 'A mobile number starts with 6, 7, 8 or 9',
      fields: { mobile: 'bad' },
    });
  });

  it('maps a dead network to status 0 NETWORK', async () => {
    await expect(apiRequest({ url: '/nowhere' })).rejects.toMatchObject({ status: 0, code: 'NETWORK' });
  });

  it('sends FormData without a Content-Type, and a token override', async () => {
    routes['POST /up'] = () => [201, {}];
    await apiRequest({ url: '/up', method: 'POST', body: new FormData(), token: 'change-1' });
    expect(headers(0)['Content-Type']).toBeUndefined();
    expect(headers(0).Authorization).toBe('Bearer change-1');
  });
});

// ---------- auth ----------
describe('auth saga', () => {
  it('login sends device fields without a token, saves the token, stores the user', async () => {
    routes['POST /mobile/auth/login'] = () => [200, { token: 't1', user }];
    const onSuccess = jest.fn();
    store.dispatch(authRequests.login({ mobile: '9810000018', password: 'Test@1234' }, { onSuccess }));
    await flush();
    expect(jsonBody(0)).toMatchObject({ mobile: '9810000018', deviceId: 'test-device-id', platform: 'ios', appVersion: '2.4.0' });
    expect(headers(0).Authorization).toBeUndefined();
    expect(getAuthToken()).toBe('t1');
    expect(await loadAuthToken()).toBe('t1'); // persisted
    expect(store.getState().auth).toMatchObject({ isLoggedIn: true, user });
    expect(onSuccess).toHaveBeenCalledWith({ token: 't1', user });
  });

  it('first login: keeps the changeToken, change-password uses it', async () => {
    routes['POST /mobile/auth/login'] = () => [200, { passwordChangeRequired: true, changeToken: 'c1' }];
    routes['POST /mobile/auth/change-password'] = () => [200, { token: 't2', user }];
    store.dispatch(authRequests.login({ mobile: '1', password: '2' }));
    await flush();
    expect(store.getState().auth).toMatchObject({ isLoggedIn: false, changeToken: 'c1' });
    store.dispatch(authRequests.changePassword({ oldPassword: '2', newPassword: '3' }));
    await flush();
    expect(headers(1).Authorization).toBe('Bearer c1');
    expect(store.getState().auth).toMatchObject({ isLoggedIn: true, changeToken: null });
  });

  it('wrong password: error with attemptsLeft, onError called, no session expiry', async () => {
    await saveAuthToken('keep');
    routes['POST /mobile/auth/login'] = () => [401, { error: 'Wrong mobile or password', code: 'INVALID_CREDENTIALS', attemptsLeft: 2 }];
    const onError = jest.fn();
    store.dispatch(authRequests.login({ mobile: '1', password: 'x' }, { onError }));
    await flush();
    const error = store.getState().auth.status.login?.error as ApiError;
    expect(error).toMatchObject({ code: 'INVALID_CREDENTIALS', attemptsLeft: 2 });
    expect(loginErrorText(error)).toBe('Wrong mobile or password · 2 attempt(s) left');
    expect(onError).toHaveBeenCalledWith(error);
    expect(getAuthToken()).toBe('keep');
  });

  it('restoreSession: no saved token marks the check done without calling the server', async () => {
    store.dispatch(authRequests.restoreSession());
    await flush();
    expect(calls).toHaveLength(0);
    expect(store.getState().auth.sessionChecked).toBe(true);
  });

  it('restoreSession: saved token is checked with /mobile/me', async () => {
    await saveAuthToken('saved');
    routes['GET /mobile/me'] = () => [200, { user }];
    store.dispatch(authRequests.restoreSession());
    await flush();
    expect(headers(0).Authorization).toBe('Bearer saved');
    expect(store.getState().auth).toMatchObject({ isLoggedIn: true, sessionChecked: true });
  });

  it('logout clears the session even when the server call fails', async () => {
    await saveAuthToken('t');
    store.dispatch(authRequests.logout());
    await flush();
    expect(getAuthToken()).toBeNull();
    expect(store.getState().auth.isLoggedIn).toBe(false);
  });
});

// ---------- onboarding ----------
describe('onboarding saga', () => {
  const open = async () => {
    routes['POST /mobile/customers'] = () => [201, { ...file(1649), resumed: false }];
    store.dispatch(onboardingRequests.createCustomer({ name: 'Sunita Devi', mobile: '9812304310', gender: 'Female', dob: '12/04/1988', pan: '', pin: '226301', village: 'Rampur' }));
    await flush();
  };

  it('create stores the file and customer id; later calls use that id', async () => {
    await open();
    expect(store.getState().onboarding).toMatchObject({ customerId: 1649, resumed: false });
    routes['POST /mobile/customers/1649/otp/send'] = () => [200, { sentTo: 'XXXXXX4310', expiresInSeconds: 300, resendAfterSec: 30, source: 'MOCK' }];
    store.dispatch(onboardingRequests.sendOtp());
    await flush();
    expect(store.getState().onboarding.otp?.sentTo).toBe('XXXXXX4310');
  });

  it('a call before any customer is open fails with NO_CUSTOMER and no request', async () => {
    store.dispatch(onboardingRequests.sendOtp());
    await flush();
    expect(calls).toHaveLength(0);
    expect(store.getState().onboarding.status.sendOtp?.error?.code).toBe('NO_CUSTOMER');
  });

  it('Aadhaar verify sends the verificationId from the Aadhaar OTP response', async () => {
    await open();
    routes['POST /mobile/customers/1649/aadhaar/otp'] = () => [200, { verificationId: 1163, aadhaarLast4: '4821', resendAfterSec: 30 }];
    routes['POST /mobile/customers/1649/aadhaar/verify'] = () => [200, file(1649, { nextAction: { step: 'photo', screen: 'FACE_MATCH', text: '', hint: '' } })];
    store.dispatch(onboardingRequests.sendAadhaarOtp({ aadhaarNumber: '234764294821', consents: [{ type: 'aadhaar_ekyc', version: 'aadhaar-ekyc-v1' }] }));
    await flush();
    const onSuccess = jest.fn();
    store.dispatch(onboardingRequests.verifyAadhaarOtp('123456', { onSuccess }));
    await flush();
    expect(jsonBody(2)).toEqual({ verificationId: 1163, otp: '123456' });
    expect(routeForScreen(onSuccess.mock.calls[0][0].nextAction.screen)).toBe('MfiFaceMatch');
  });

  it('kyc-ids keeps panMessage; delete with an empty body refetches the file', async () => {
    await open();
    routes['PUT /mobile/customers/1649/kyc-ids'] = () => [200, { ...file(1649), panMessage: 'PAN name differs' }];
    store.dispatch(onboardingRequests.saveKycIds({ voterId: 'ABC1237731', pan: 'ABCDE1234F' }));
    await flush();
    expect(store.getState().onboarding.panMessage).toBe('PAN name differs');

    routes['DELETE /mobile/customers/1649/documents/passbook'] = () => [204, undefined];
    routes['GET /mobile/customers/1649'] = () => [200, file(1649, { doneCount: 3 })];
    store.dispatch(onboardingRequests.deleteDocument('passbook'));
    await flush();
    expect(store.getState().onboarding.file?.doneCount).toBe(3);
  });

  it('photo upload posts multipart to the document type', async () => {
    await open();
    routes['POST /mobile/customers/1649/documents/voterFront'] = () => [201, file(1649)];
    store.dispatch(onboardingRequests.uploadDocument({ type: 'voterFront', file: toUploadFile({ uri: 'file:///a/b.png' }) }));
    await flush();
    expect(calls[1].init.body).toBeInstanceOf(FormData);
    expect(store.getState().onboarding.status.uploadDocument).toEqual({ loading: false, error: null });
  });

  it('401 TOKEN_INVALID ends the session and clears every module', async () => {
    await saveAuthToken('old');
    await open();
    routes['GET /mobile/customers/1649'] = () => [401, { error: 'Session expired', code: 'TOKEN_INVALID' }];
    store.dispatch(onboardingRequests.getCustomer(1649));
    await flush();
    expect(getAuthToken()).toBeNull();
    expect(store.getState().onboarding.customerId).toBeNull();
  });
});

// ---------- master + customers ----------
describe('master and customers sagas', () => {
  it('unknown PIN: error PINCODE_UNKNOWN, no stale PIN result', async () => {
    routes['GET /mobile/pincodes/999999'] = () => [404, { error: 'PIN not found', code: 'PINCODE_UNKNOWN' }];
    store.dispatch(masterRequests.checkPincode('999999'));
    await flush();
    expect(store.getState().master.pincode).toBeNull();
    expect(store.getState().master.status.checkPincode?.error?.code).toBe('PINCODE_UNKNOWN');
  });

  it('consent texts load with ?for=microfinance and turn into the consents to send', async () => {
    const items = [{ type: 'bureau_pull', version: 'bureau-mf-v1', title: '', text: '' }, { type: 'terms', version: 'terms-v1', title: '', text: '' }];
    routes['GET /mobile/consent-texts?for=microfinance&language=en'] = () => [200, { items }];
    store.dispatch(masterRequests.fetchConsentTexts());
    await flush();
    expect(consentsToSend(store.getState().master.consentTexts)).toEqual([
      { type: 'bureau_pull', version: 'bureau-mf-v1' },
      { type: 'terms', version: 'terms-v1' },
    ]);
  });

  it('list then next page appends with before=nextCursor; no cursor means no call', async () => {
    const item = (id: number) => ({ id, name: `C${id}`, screen: 'CONSENT' });
    routes['GET /mobile/customers?segment=applications&status=draft'] = () => [200, { items: [item(3), item(2)], total: 3, nextCursor: 2, counts: { all: 3, draft: 3 } }];
    routes['GET /mobile/customers?segment=applications&status=draft&before=2'] = () => [200, { items: [item(1)], total: 3, nextCursor: null }];
    store.dispatch(customersRequests.fetchCustomers({ segment: 'applications', status: 'draft' }));
    await flush();
    store.dispatch(customersRequests.fetchMoreCustomers());
    await flush();
    expect(store.getState().customers.items.map(i => i.id)).toEqual([3, 2, 1]);
    expect(store.getState().customers.counts).toMatchObject({ draft: 3 });
    store.dispatch(customersRequests.fetchMoreCustomers());
    await flush();
    expect(calls).toHaveLength(2);
  });
});

// ---------- doc rules ----------
describe('doc rules', () => {
  const allConsents = [
    { type: 'bureau_pull', version: 'bureau-mf-v1' },
    { type: 'aadhaar_ekyc', version: 'aadhaar-ekyc-v1' },
    { type: 'terms', version: 'terms-v1' },
    { type: 'privacy', version: 'privacy-v1' },
  ] as const;
  const open = async () => {
    routes['POST /mobile/customers'] = () => [200, { ...file(1649), resumed: true }];
    store.dispatch(onboardingRequests.createCustomer({ name: 'Sunita Devi', mobile: '9812304310', gender: 'Female', dob: '12/04/1988', pan: '', pin: '226301', village: 'Rampur' }));
    await flush();
  };

  it('lookups (3) load once right after login', async () => {
    routes['POST /mobile/auth/login'] = () => [200, { token: 't1', user }];
    routes['GET /mobile/lookups'] = () => [200, { gender: [], limits: { ageMin: 18 } }];
    store.dispatch(authRequests.login({ mobile: '9810000018', password: 'x' }));
    await flush();
    expect(calls.map(c => c.path)).toEqual(['/mobile/auth/login', '/mobile/lookups']);
    expect(store.getState().master.lookups?.limits.ageMin).toBe(18);
  });

  it('OTP verify (8) is not sent unless all four consents are ticked', async () => {
    await open();
    store.dispatch(onboardingRequests.verifyOtp({ otp: '123456', consents: allConsents.slice(0, 3), language: 'hi', readAloud: true }));
    await flush();
    expect(calls).toHaveLength(1); // only the create call
    expect(store.getState().onboarding.status.verifyOtp?.error?.code).toBe('CONSENT_REQUIRED');
    expect(store.getState().onboarding.resumed).toBe(true);
  });

  it('CONSENT_VERSION_STALE reloads the consent texts (6)', async () => {
    await open();
    routes['POST /mobile/customers/1649/otp/verify'] = () => [409, { error: 'Consent text changed', code: 'CONSENT_VERSION_STALE' }];
    routes['GET /mobile/consent-texts?for=microfinance&language=en'] = () => [200, { items: [] }];
    store.dispatch(onboardingRequests.verifyOtp({ otp: '123456', consents: [...allConsents], language: 'hi', readAloud: true }));
    await flush();
    expect(calls.map(c => c.path)).toContain('/mobile/consent-texts?for=microfinance&language=en');
  });

  it('errors route back: STEP_OUT_OF_ORDER uses screen, AADHAAR_MISMATCH opens NEW_CUSTOMER; both wrong-OTP codes match', () => {
    expect(routeForError({ status: 400, code: 'STEP_OUT_OF_ORDER', message: '', screen: 'OTHER_KYC' })).toBe('MfiOtherKyc');
    expect(routeForError({ status: 409, code: 'AADHAAR_MISMATCH', message: '' })).toBe('MfiNewCustomer');
    expect(routeForError({ status: 400, code: 'VALIDATION', message: '' })).toBeNull();
    expect(isWrongOtp({ status: 400, code: 'OTP_INCORRECT', message: '' })).toBe(true);
    expect(isWrongOtp({ status: 400, code: 'OTP_INVALID', message: '' })).toBe(true);
  });
});

// ---------- helpers ----------
describe('helpers', () => {
  it('map server values to the app', () => {
    expect(roleFromUser({ role: 'Branch Manager' })).toBe('BRANCH_MANAGER');
    expect(routeForScreen('APPLICATION_HUB')).toBe('MfiApplicationHub');
    expect(routeForScreen('SOMETHING_NEW')).toBe('MfiCustomerOnboarding');
    expect(toDropdownOptions([{ code: 'F', label: 'Female', labelHi: 'महिला' }], 'hi')).toEqual([{ label: 'महिला', value: 'Female' }]);
    expect(toUploadFile({ uri: 'file:///x/doc.pdf' })).toEqual({ uri: 'file:///x/doc.pdf', name: 'doc.pdf', type: 'application/pdf' });
  });
});
