/**
 * In-memory LoanSetu agent API for the click-through tests. Same URLs, payloads, codes and customer-file
 * shape as the backend doc ("LoanSetu agent app: customer onboarding API"), so the screens and the real
 * redux-saga layer run end to end without a server. `install()` swaps global.fetch; `reset()` clears it.
 *
 * Test data follows the doc: agent 9810000018 / Test@1234, every OTP 123456, Aadhaar 234764294821,
 * Voter ID ABC1237731 passes, ABC1233333 fails (lenders), ABC1235555 has no score, ABC1237777 = bureau down.
 */
export const AGENT = { mobile: '9810000018', password: 'Test@1234' };
/** First login: answers passwordChangeRequired. */
export const NEW_AGENT = { mobile: '9810000019', password: 'Temp@1234' };
export const OTP = '123456';
export const AADHAAR = '234764294821';

export const USER = {
  id: 19, name: 'Pinky Sharma', empCode: 'EMP0019', role: 'Field Officer', branch: 'Lucknow Branch', branchCode: 'LKO01',
  phoneModel: 'Test Phone', appVersion: '2.4.0', lastLoginAt: '2026-12-13T09:51:19.947Z',
  product: { code: 'MF01', name: 'Microfinance (JLG)' }, permissions: ['leads:read', 'leads:write', 'kyc:write'],
};

const opt = (label: string, labelHi = label) => ({ code: label.toUpperCase().replace(/\W+/g, '_'), label, labelHi });
export const LOOKUPS = {
  gender: [opt('Female', 'महिला'), opt('Male', 'पुरुष'), opt('Other', 'अन्य')],
  marital: ['Married', 'Unmarried', 'Widowed', 'Separated'].map(l => opt(l)),
  education: ['Illiterate', 'Up to 5th', 'Up to 8th', '10th pass', '12th pass', 'Graduate', 'Postgraduate'].map(l => opt(l)),
  occupation: ['Dairy', 'Farming', 'Tailoring', 'Small shop', 'Daily wage', 'Homemaker', 'Other'].map(l => opt(l)),
  relation: ['Husband', 'Father'],
  residence: ['Owned', 'Rented', 'Family-owned'],
  states: ['Uttar Pradesh', 'Bihar'],
  languages: [{ label: 'English', value: 'en' }, { label: 'Hindi', value: 'hi' }],
  limits: { ageMin: 18, ageMax: 60, householdMax: 20, faceMatchPass: 80, maxLenders: 3, debtCap: 200000 },
};

export const CONSENT_TEXTS = [
  { type: 'bureau_pull', version: 'bureau-mf-v1', title: 'Credit bureau check', text: 'I allow LoanSetu to get my credit report, only to decide on my loan.' },
  { type: 'aadhaar_ekyc', version: 'aadhaar-ekyc-v1', title: 'Aadhaar e-KYC (OTP)', text: 'I allow LoanSetu to check my identity with Aadhaar eKYC.' },
  { type: 'terms', version: 'terms-v1', title: 'Terms of use', text: 'I agree to the terms of use.' },
  { type: 'privacy', version: 'privacy-v1', title: 'Privacy notice', text: 'I agree to this privacy notice.' },
];

const PINS: Record<string, { area: string; district: string; served: boolean }> = {
  '226301': { area: 'Kothi', district: 'Lucknow', served: true },
  '226001': { area: 'Hazratganj', district: 'Lucknow', served: true },
  '226010': { area: 'Gomti Nagar', district: 'Lucknow', served: true },
  '110001': { area: 'Connaught Place', district: 'New Delhi', served: false },
};

// ---------------- customer records ----------------

export interface Rec {
  id: number;
  name: string; mobile: string; gender: string; dob: string; pan: string; pin: string; village: string;
  consentAt?: string;
  aadhaarAt?: string;
  livePhoto?: { matched: boolean; score: number; pass: number; livenessPassed: boolean; takenAt: string };
  personal?: any;
  address?: any;
  otherKyc?: { voterId: string; pan: string | null; panVerified: boolean };
  docs: Record<string, { fileName: string; uploadedAt: string } | undefined>;
  creditCheck?: any;
  application?: { id: number; applicationNo: string; status: string };
  otpTries: number;
  aadhaarTries: number;
  verificationId?: number;
}

/** Stages a test can seed a customer at (each one includes the ones before). */
export type Stage = 'captured' | 'consented' | 'aadhaar' | 'photo' | 'personal' | 'address' | 'kyc' | 'checked';
const STAGES: Stage[] = ['captured', 'consented', 'aadhaar', 'photo', 'personal', 'address', 'kyc', 'checked'];

const NOW = '2026-12-13T09:51:20.180Z';
const age = (dob: string) => {
  const [d, m, y] = dob.split('/').map(Number);
  const now = new Date(2026, 11, 13);
  return now.getFullYear() - y - (now.getMonth() + 1 < m || (now.getMonth() + 1 === m && now.getDate() < d) ? 1 : 0);
};
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const dobLabel = (dob: string) => {
  const [d, m, y] = dob.split('/').map(Number);
  return `${d} ${MONTHS[m - 1]} ${y}`;
};

const screenOf = (r: Rec): { step: string; screen: string; text: string; hint: string } | null => {
  if (!r.consentAt) return { step: 'consent', screen: 'CONSENT', text: 'Take consent & mobile OTP', hint: 'The OTP goes to the customer’s mobile' };
  if (!r.aadhaarAt) return { step: 'aadhaar', screen: 'AADHAAR_KYC', text: 'Verify Aadhaar', hint: 'The OTP goes to the Aadhaar mobile' };
  if (!r.livePhoto?.matched) return { step: 'photo', screen: 'FACE_MATCH', text: 'Take live photo', hint: 'Face match against the Aadhaar photo' };
  if (!r.personal) return { step: 'personal', screen: 'PERSONAL_DETAILS', text: 'Add personal details', hint: 'Family, education, household' };
  if (!r.address) return { step: 'address', screen: 'ADDRESS', text: 'Confirm the address', hint: 'Pre-filled from Aadhaar' };
  if (!r.otherKyc || !r.docs.voterFront || !r.docs.voterBack) return { step: 'other_kyc', screen: 'OTHER_KYC', text: 'Add Voter ID & documents', hint: 'Voter ID and both sides of the card' };
  if (!r.creditCheck) return { step: 'credit_check', screen: 'CREDIT_CHECK', text: 'Run credit check', hint: 'Bureau by Aadhaar reference and Voter ID' };
  if (r.creditCheck.eligible) return { step: 'application', screen: 'APPLICATION_HUB', text: 'Open the loan application', hint: 'Draft application ready' };
  return null;
};

/** The customer file for a record: a copy, so the store (which freezes what it holds) never shares the server's objects. */
export const fileOf = (r: Rec) => JSON.parse(JSON.stringify(buildFile(r)));

const buildFile = (r: Rec) => {
  const next = screenOf(r);
  const profileDone = !!(r.personal && r.address && r.otherKyc && r.docs.voterFront && r.docs.voterBack);
  const flags = [true, !!r.consentAt, !!(r.aadhaarAt && r.livePhoto?.matched), profileDone, !!r.creditCheck, !!r.application];
  const firstOpen = flags.indexOf(false);
  const stepStatus = (i: number) =>
    flags[i] ? 'done' : i === firstOpen ? (i === 4 && r.creditCheck && !r.creditCheck.eligible ? 'failed' : 'current') : 'pending';
  const steps = [
    ['captured', 'Captured', 'Customer captured', NOW],
    ['mobile_consent', 'Mobile OTP', 'Mobile OTP & consent', r.consentAt],
    ['aadhaar_photo', 'Aadhaar & photo', 'Aadhaar KYC & live photo', r.aadhaarAt],
    ['profile', 'Profile', 'Profile · personal, address, Voter ID, documents', null],
    ['credit_check', 'Credit check', 'Credit bureau check', null],
    ['application', 'Apply', 'Application opened', null],
  ].map(([key, label, title, at], i) => {
    const status = r.creditCheck && !r.creditCheck.eligible && key === 'credit_check' ? 'failed' : stepStatus(i);
    return { key, label, title, status, at: status === 'done' ? at ?? null : null };
  });
  const doneCount = flags.filter(Boolean).length;
  return {
    customer: {
      id: r.id, customerNo: `CUS-${String(r.id).padStart(6, '0')}`, name: r.name, mobile: r.mobile, gender: r.gender,
      dob: r.dob, dobLabel: dobLabel(r.dob), age: age(r.dob), pan: r.pan || null, pin: r.pin, village: r.village,
      branch: 'Lucknow Branch', officer: USER.name, capturedAt: NOW, kycStatus: r.aadhaarAt ? 'VERIFIED' : 'PENDING',
      locked: { mobile: !!r.consentAt, nameAndDob: !!r.aadhaarAt, ids: !!r.creditCheck },
    },
    steps,
    doneCount,
    totalSteps: 6,
    progress: `${doneCount} of 6 onboarding steps done`,
    nextAction: next,
    eligibilityStatus: r.creditCheck ? (r.creditCheck.eligible ? 'Eligible' : 'Not Eligible') : 'Pending',
    consent: r.consentAt
      ? { verifiedAt: r.consentAt, items: CONSENT_TEXTS.map(t => ({ type: t.type, version: t.version, givenAt: r.consentAt, readAloud: false })) }
      : null,
    aadhaar: r.aadhaarAt
      ? {
          verifiedAt: r.aadhaarAt, aadhaarLast4: AADHAAR.slice(-4), mode: 'OTP', name: r.name.toUpperCase(), dob: r.dob,
          gender: r.gender.charAt(0), address: `Ward 6, House 112, ${r.village}, Kothi, Lucknow ${r.pin}`, hasPhoto: true,
        }
      : null,
    livePhoto: r.livePhoto ?? null,
    personal: r.personal ?? null,
    address: r.address
      ? r.address
      : r.aadhaarAt
        ? { house: 'Ward 6, House 112', village: r.village, postOffice: 'Kothi', district: 'Lucknow', pin: r.pin, state: 'Uttar Pradesh', years: null, residence: null, sameAsCurrent: true, permanent: null, fromAadhaar: true, saved: false }
        : null,
    otherKyc: r.otherKyc ?? null,
    documents: [
      ...(['voterFront', 'voterBack'] as const).map(t => ({
        type: t, name: t === 'voterFront' ? 'Voter ID · front' : 'Voter ID · back', required: true,
        status: r.docs[t] ? 'uploaded' : 'missing', ...(r.docs[t] ? { documentId: r.id * 10 + (t === 'voterFront' ? 1 : 2), ...r.docs[t] } : {}),
      })),
      { type: 'aadhaar', name: 'Aadhaar · front & back', required: false, status: 'notNeeded' },
      { type: 'passbook', name: 'Bank passbook · first page', required: false, status: r.docs.passbook ? 'uploaded' : 'missing', ...(r.docs.passbook ?? {}) },
    ],
    creditCheck: r.creditCheck ?? null,
    application: r.application ?? null,
    vendorMode: 'mock',
  };
};

const BUREAU: Record<string, any> = {
  ABC1233333: { eligible: false, score: 701, lenders: 3, outstanding: 96000, title: 'Not eligible for a group loan', description: 'Already has loans from 3 other microfinance lenders. LoanSetu allows at most 3 lenders including us.' },
  ABC1234444: { eligible: false, score: 690, lenders: 2, outstanding: 210000, title: 'Not eligible for a group loan', description: 'Microfinance debt is above the ₹2,00,000 cap.' },
  ABC1239999: { eligible: false, score: 610, lenders: 1, outstanding: 20000, title: 'Not eligible for a group loan', description: 'Has an overdue loan in the last 24 months.' },
  ABC1235555: { eligible: true, score: null, lenders: 0, outstanding: 0 },
};

// ---------------- the fake server ----------------

type Reply = [number, unknown];
interface State {
  customers: Map<number, Rec>;
  nextId: number;
  tokens: Set<string>;
  changeTokens: Set<string>;
  loginMisses: number;
  /** Next live photo does not match (one-shot). */
  faceMismatchNext: boolean;
  /** Next call to this path answers with this (one-shot), e.g. a 500 or a network error. */
  failNext: Map<string, Reply | 'network'>;
}
let state: State;
export const calls: { method: string; path: string; body: any; auth?: string }[] = [];

export const reset = () => {
  state = { customers: new Map(), nextId: 1649, tokens: new Set(), changeTokens: new Set(), loginMisses: 0, faceMismatchNext: false, failNext: new Map() };
  calls.length = 0;
};
reset();

export const api = () => state;

/** A customer of this agent at a given stage (each stage includes the ones before). Returns the record. */
export const seedCustomer = (
  stage: Stage = 'captured',
  who: Partial<Pick<Rec, 'name' | 'mobile' | 'gender' | 'dob' | 'pin' | 'village'>> & { voterId?: string } = {},
): Rec => {
  const r: Rec = {
    id: state.nextId++, name: 'Sunita Devi', mobile: '9812304310', gender: 'Female', dob: '12/04/1988', pan: '', pin: '226301', village: 'Rampur',
    docs: {}, otpTries: 3, aadhaarTries: 3, ...who,
  };
  const at = STAGES.indexOf(stage);
  if (at >= 1) r.consentAt = NOW;
  if (at >= 2) r.aadhaarAt = NOW;
  if (at >= 3) r.livePhoto = { matched: true, score: 96, pass: 80, livenessPassed: true, takenAt: NOW };
  if (at >= 4) r.personal = { gender: r.gender, marital: 'Married', relation: 'Husband', relativeName: 'Ramesh Yadav', mother: 'Shanti Devi', education: 'Up to 8th', occupation: 'Dairy', alternate: null, household: 5, earning: 2 };
  if (at >= 5) r.address = { house: 'Ward 6, House 112', village: r.village, postOffice: 'Kothi', district: 'Lucknow', pin: r.pin, state: 'Uttar Pradesh', years: 12, residence: 'Owned', sameAsCurrent: true, permanent: null, fromAadhaar: true, saved: true };
  if (at >= 6) {
    r.otherKyc = { voterId: who.voterId ?? 'ABC1237731', pan: null, panVerified: false };
    r.docs.voterFront = { fileName: 'front.jpg', uploadedAt: NOW };
    r.docs.voterBack = { fileName: 'back.jpg', uploadedAt: NOW };
  }
  if (at >= 7) runBureau(r);
  state.customers.set(r.id, r);
  return r;
};

/** A valid session token the tests can install without going through Login. */
export const issueToken = () => {
  const t = `tok-${state.tokens.size + 1}`;
  state.tokens.add(t);
  return t;
};

const runBureau = (r: Rec) => {
  const b = BUREAU[r.otherKyc!.voterId] ?? { eligible: true, score: 742, lenders: 1, outstanding: 14000 };
  const lenders = b.lenders + 1;
  r.creditCheck = {
    status: 'Completed', eligible: b.eligible, score: b.score, lenders: b.lenders, outstanding: b.outstanding, enquiries: 2, clean: r.otherKyc!.voterId !== 'ABC1239999',
    guardrails: [
      { key: 'lenders', ok: lenders <= 3, text: `Lenders including LoanSetu: ${lenders}`, note: '(max 3)' },
      { key: 'debt', ok: b.outstanding <= 200000, text: `MFI debt ₹${b.outstanding.toLocaleString('en-IN')}`, note: '(cap ₹2,00,000)' },
      { key: 'history', ok: r.otherKyc!.voterId !== 'ABC1239999', text: 'No overdue · max DPD 0 in 24 months · no write-off', note: null },
    ],
    title: b.title ?? null,
    description: b.description ?? null,
  };
  if (b.eligible) r.application = { id: 1228 + r.id, applicationNo: `APP-26-0${1228 + r.id}`, status: 'Draft' };
};

const err = (status: number, code: string, error: string, extra: object = {}): Reply => [status, { error, code, ...extra }];
const masked = (m: string) => `XXXXXX${m.slice(-4)}`;

const listItem = (r: Rec) => {
  const f = fileOf(r);
  const next = f.nextAction;
  return {
    id: r.id, customerNo: f.customer.customerNo, name: r.name, mobile: r.mobile,
    chip: r.creditCheck
      ? r.creditCheck.eligible ? { label: 'KYC verified', tone: 'success', icon: 'shieldCheck' } : { label: 'Not eligible', tone: 'danger', icon: 'xOct' }
      : { label: r.aadhaarAt ? 'KYC verified' : 'KYC pending', tone: r.aadhaarAt ? 'success' : 'warning', icon: r.aadhaarAt ? 'shieldCheck' : 'clock' },
    step: r.application ? 2 : 1, totalSteps: 10,
    stage: next ? `${next.text} next` : 'Onboarding stopped',
    screen: next?.screen ?? 'CUSTOMER_ONBOARDING',
    amount: null, product: r.application ? 'Scheme not chosen yet' : 'Onboarding', score: r.creditCheck?.score ?? null,
    date: 'Today', lastActivityAt: NOW, group: null, application: r.application ?? null, loanAccountId: null,
  };
};

const handle = (method: string, path: string, query: URLSearchParams, body: any, auth: string | undefined): Reply => {
  const route = `${method} ${path}`;
  const authed = () => !!auth && state.tokens.has(auth.replace('Bearer ', ''));

  // -------- auth (1, change-password, 2, logout) --------
  if (route === 'POST /mobile/auth/login') {
    if (state.loginMisses >= 3) return err(429, 'RATE_LIMITED', 'Too many wrong passwords. Try again in 15 minutes.', { retryAfterSec: 900 });
    if (body.mobile === NEW_AGENT.mobile && body.password === NEW_AGENT.password) {
      const t = 'chg-1';
      state.changeTokens.add(t);
      return [200, { passwordChangeRequired: true, changeToken: t }];
    }
    if (body.mobile !== AGENT.mobile || body.password !== AGENT.password) {
      state.loginMisses += 1;
      if (state.loginMisses >= 3) return err(429, 'RATE_LIMITED', 'Too many wrong passwords. Try again in 15 minutes.', { retryAfterSec: 900 });
      return err(401, 'INVALID_CREDENTIALS', 'Mobile number or password is incorrect', { attemptsLeft: 3 - state.loginMisses });
    }
    state.loginMisses = 0;
    return [200, { token: issueToken(), user: USER }];
  }
  if (route === 'POST /mobile/auth/change-password') {
    if (!auth || !state.changeTokens.has(auth.replace('Bearer ', ''))) return err(401, 'TOKEN_INVALID', 'invalid or expired token');
    if (!body.newPassword || body.newPassword.length < 8) return err(400, 'VALIDATION', 'Use at least 8 characters', { fields: { newPassword: 'Use at least 8 characters' } });
    return [200, { token: issueToken(), user: USER }];
  }
  if (!authed()) return err(401, auth ? 'TOKEN_INVALID' : 'TOKEN_MISSING', auth ? 'invalid or expired token' : 'missing auth token');
  if (route === 'GET /mobile/me') return [200, { user: USER }];
  if (route === 'POST /mobile/auth/logout') {
    state.tokens.delete(auth!.replace('Bearer ', ''));
    return [200, { ok: true }];
  }

  // -------- master data (3, 4, 6) --------
  if (route === 'GET /mobile/lookups') return [200, LOOKUPS];
  let m = /^GET \/mobile\/pincodes\/(\d+)$/.exec(route);
  if (m) {
    const p = PINS[m[1]];
    if (!p) return err(404, 'PINCODE_UNKNOWN', 'We do not know this PIN code');
    return [200, {
      pincode: m[1], area: p.area, district: p.district, state: p.served ? 'Uttar Pradesh' : 'Delhi', branch: 'Lucknow Branch', servedByBranch: p.served,
      message: p.served ? 'Lucknow Branch serves this PIN' : 'Lucknow Branch does not serve this PIN code',
    }];
  }
  if (route === 'GET /mobile/consent-texts') return [200, { items: CONSENT_TEXTS }];

  // -------- customer list --------
  if (route === 'GET /mobile/customers') {
    const segment = query.get('segment') ?? 'onboarding';
    const status = query.get('status') ?? 'all';
    const q = (query.get('q') ?? '').toLowerCase();
    const limit = Number(query.get('limit') ?? 20);
    const before = query.get('before');
    const all = [...state.customers.values()].sort((a, b) => b.id - a.id);
    const inSegment = all.filter(r => (segment === 'applications' ? !!r.application : true));
    const counts = { all: inSegment.length, draft: inSegment.filter(r => r.application?.status === 'Draft').length, submitted: 0, sentBack: 0, sanctioned: 0 };
    const filtered = inSegment
      .filter(r => segment !== 'applications' || status === 'all' || (status === 'draft' && r.application?.status === 'Draft'))
      .filter(r => !q || `${r.name} ${r.mobile} CUS-${String(r.id).padStart(6, '0')} ${r.otherKyc?.voterId ?? ''}`.toLowerCase().includes(q))
      .filter(r => !before || r.id < Number(before));
    const page = filtered.slice(0, limit);
    return [200, {
      items: page.map(listItem), total: filtered.length, nextCursor: filtered.length > limit ? page[page.length - 1].id : null,
      ...(segment === 'applications' ? { counts } : {}),
    }];
  }

  // -------- 5: new customer --------
  if (route === 'POST /mobile/customers') {
    const fields: Record<string, string> = {};
    if (!/^[6-9]\d{9}$/.test(body.mobile ?? '')) fields.mobile = 'A mobile number starts with 6, 7, 8 or 9';
    if (!body.dob) fields.dob = 'Select the date of birth';
    if (!body.name?.trim()) fields.name = 'Enter the full name';
    if (Object.keys(fields).length) return err(400, 'VALIDATION', Object.values(fields)[0], { fields });
    if (body.mobile === '9999999999') return err(409, 'DUPLICATE_LEAD', 'This customer is with another agent');
    const existing = [...state.customers.values()].find(r => r.mobile === body.mobile);
    if (existing) return [200, { ...fileOf(existing), resumed: true }];
    const r = seedCustomer('captured', { name: body.name, mobile: body.mobile, gender: body.gender, dob: body.dob, pin: body.pin, village: body.village });
    r.pan = body.pan ?? '';
    return [201, { ...fileOf(r), resumed: false }];
  }

  m = /^(GET|PATCH) \/mobile\/customers\/(\d+)$/.exec(route);
  if (m) {
    const r = state.customers.get(Number(m[2]));
    if (!r) return err(404, 'NOT_FOUND', 'Customer not found');
    if (m[1] === 'GET') return [200, fileOf(r)];
    if (r.application) return err(409, 'APPLICATION_STARTED', 'the loan application is already open — change the details there');
    if (r.consentAt && body.mobile && body.mobile !== r.mobile) return err(409, 'IDENTITY_LOCKED', 'The mobile is locked after the OTP');
    if (r.aadhaarAt && ((body.name && body.name !== r.name) || (body.dob && body.dob !== r.dob))) return err(409, 'IDENTITY_LOCKED', 'Name and DOB are locked after Aadhaar');
    Object.assign(r, body);
    return [200, fileOf(r)];
  }

  m = /^(POST|PUT|DELETE|GET) \/mobile\/customers\/(\d+)\/(.+)$/.exec(route);
  if (!m) return err(404, 'NOT_FOUND', `No route ${route}`);
  const r = state.customers.get(Number(m[2]));
  if (!r) return err(404, 'NOT_FOUND', 'Customer not found');
  const sub = `${m[1]} ${m[3]}`;
  const outOfOrder = (screen: string) => err(400, 'STEP_OUT_OF_ORDER', 'Finish the earlier step first', { screen });

  switch (sub) {
    case 'POST otp/send':
      if (r.consentAt) return outOfOrder(screenOf(r)?.screen ?? 'CUSTOMER_ONBOARDING');
      r.otpTries = 3;
      return [200, { sentTo: masked(r.mobile), expiresInSeconds: 300, resendAfterSec: 30, source: 'MOCK' }];
    case 'POST otp/verify': {
      const types = (body.consents ?? []).map((c: any) => c.type);
      if (CONSENT_TEXTS.some(t => !types.includes(t.type))) return err(400, 'CONSENT_REQUIRED', 'All four consents must be ticked');
      if (r.otpTries <= 0) return err(429, 'OTP_LOCKED', '3 wrong OTPs. Send a new OTP.');
      if (body.otp !== OTP) {
        r.otpTries -= 1;
        if (r.otpTries <= 0) return err(429, 'OTP_LOCKED', '3 wrong OTPs. Send a new OTP.');
        return err(400, 'OTP_INCORRECT', `incorrect OTP — ${r.otpTries} attempt(s) left`, { triesLeft: r.otpTries });
      }
      r.consentAt = NOW;
      return [200, fileOf(r)];
    }
    case 'POST aadhaar/otp':
      if (!r.consentAt) return outOfOrder('CONSENT');
      if (body.aadhaarNumber !== AADHAAR) return err(400, 'AADHAAR_NOT_FOUND', 'No Aadhaar found for this number. Check the 12 digits.');
      r.verificationId = 1163;
      r.aadhaarTries = 3;
      return [200, { verificationId: 1163, aadhaarLast4: AADHAAR.slice(-4), resendAfterSec: 30 }];
    case 'POST aadhaar/verify':
      if (body.verificationId !== r.verificationId) return err(400, 'STEP_OUT_OF_ORDER', 'Send the Aadhaar OTP first', { screen: 'AADHAAR_KYC' });
      if (body.otp !== OTP) {
        r.aadhaarTries -= 1;
        return r.aadhaarTries <= 0
          ? err(429, 'OTP_LOCKED', '3 wrong OTPs. Send a new OTP.')
          : err(400, 'OTP_INVALID', 'The OTP is not correct', { triesLeft: r.aadhaarTries });
      }
      if (r.dob !== '12/04/1988') return err(409, 'AADHAAR_MISMATCH', 'Name or date of birth does not match Aadhaar', { screen: 'NEW_CUSTOMER' });
      r.aadhaarAt = NOW;
      return [200, fileOf(r)];
    case 'POST live-photo':
      if (!r.aadhaarAt) return outOfOrder('AADHAAR_KYC');
      r.livePhoto = state.faceMismatchNext
        ? { matched: false, score: 41, pass: 80, livenessPassed: true, takenAt: NOW }
        : { matched: true, score: 96, pass: 80, livenessPassed: true, takenAt: NOW };
      state.faceMismatchNext = false;
      return [200, fileOf(r)];
    case 'PUT personal':
      if (!r.livePhoto?.matched) return outOfOrder('FACE_MATCH');
      if (body.earning > body.household) return err(400, 'VALIDATION', 'Earning members cannot be more than the household', { fields: { earning: 'Earning members cannot be more than the household' } });
      r.personal = { ...body, alternate: body.alternate || null };
      return [200, fileOf(r)];
    case 'PUT address':
      if (!r.personal) return outOfOrder('PERSONAL_DETAILS');
      r.address = { ...body, district: PINS[body.pin]?.district ?? 'Lucknow', fromAadhaar: true, saved: true };
      return [200, fileOf(r)];
    case 'PUT kyc-ids':
      if (!r.address) return outOfOrder('ADDRESS');
      if (body.voterId === 'ABC1111111') return err(409, 'DUPLICATE_VOTER_ID', 'This Voter ID belongs to another customer');
      r.otherKyc = { voterId: body.voterId, pan: body.pan || null, panVerified: !!body.pan && body.pan !== 'ABCDE9999Z' };
      return [200, { ...fileOf(r), panMessage: body.pan === 'ABCDE9999Z' ? 'PAN name does not match the customer' : null }];
    case 'POST credit-check':
      if (screenOf(r)?.screen !== 'CREDIT_CHECK') return outOfOrder(screenOf(r)?.screen ?? 'CUSTOMER_ONBOARDING');
      if (r.otherKyc!.voterId === 'ABC1237777') return err(502, 'VENDOR_UNAVAILABLE', 'The credit bureau is down. Try again in a few minutes.');
      runBureau(r);
      return [200, { ...fileOf(r), reusedReport: false }];
  }
  m = /^(POST|DELETE|GET) documents\/(\w+)(\/file)?$/.exec(sub);
  if (m) {
    if (m[1] === 'GET') return r.docs[m[2]] ? [200, 'PNG'] : err(404, 'NOT_FOUND', 'No file');
    if (!['voterFront', 'voterBack', 'passbook'].includes(m[2])) return err(400, 'FILE_TYPE_INVALID', 'Unknown document type');
    if (m[1] === 'DELETE') {
      r.docs[m[2]] = undefined;
      return [204, undefined];
    }
    r.docs[m[2]] = { fileName: `${m[2]}.jpg`, uploadedAt: NOW };
    return [201, fileOf(r)];
  }
  return err(404, 'NOT_FOUND', `No route ${route}`);
};

const fakeFetch = async (url: string, init: RequestInit = {}) => {
  const u = new URL(url);
  const method = (init.method ?? 'GET').toUpperCase();
  const path = u.pathname;
  const isForm = typeof FormData !== 'undefined' && init.body instanceof FormData;
  const body = init.body && !isForm ? JSON.parse(init.body as string) : isForm ? '<form>' : undefined;
  const auth = (init.headers as Record<string, string> | undefined)?.Authorization;
  calls.push({ method, path, body, auth });
  const forced = state.failNext.get(`${method} ${path}`);
  if (forced) state.failNext.delete(`${method} ${path}`);
  if (forced === 'network') throw new TypeError('Network request failed');
  const [status, payload] = forced ?? handle(method, path, u.searchParams, body, auth);
  return {
    ok: status >= 200 && status < 300,
    status,
    text: async () => (payload === undefined ? '' : typeof payload === 'string' ? payload : JSON.stringify(payload)),
  };
};

export const install = () => {
  (globalThis as any).fetch = jest.fn(fakeFetch);
};
