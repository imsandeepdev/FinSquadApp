/**
 * In-memory LoanSetu agent API for the click-through tests. Same URLs, payloads, codes and customer-file
 * shape as the backend doc ("LoanSetu agent app: customer onboarding API"), so the screens and the real
 * redux-saga layer run end to end without a server. `install()` swaps global.fetch; `reset()` clears it.
 *
 * Test data follows the doc: agent 9810000018 / Fake@1234, every OTP 123456, Aadhaar 234764294821,
 * Voter ID ABC1237731 passes, ABC1233333 fails (lenders), ABC1235555 has no score, ABC1237777 = bureau down.
 */
import { handleMoney, resetMoney } from './fakeMoney';

export const AGENT = { staffId: 'EMP0019', branchId: 'LKO01', mobile: '9810000018', password: 'Fake@1234' };
/** The OTP the fake server sends for a registration or a forgotten password. */
export const REGISTER_OTP = '482913';
export const MANAGER = { name: 'Ramesh Kumar', mobile: '9810000001' };
/** First login: answers passwordChangeRequired. */
export const NEW_AGENT = { staffId: 'EMP0020', mobile: '9810000019', password: 'Temp@1234' };
export const OTP = '123456';
export const AADHAAR = '234764294821';

export const USER = {
  id: 19, name: 'Pinky Sharma', empCode: 'EMP0019', role: 'Field Officer', branch: 'Lucknow Branch', branchCode: 'LKO01',
  phoneModel: 'Test Phone', appVersion: '2.4.0', lastLoginAt: '2026-12-13T09:51:19.947Z',
  product: { code: 'MF01', name: 'Microfinance (JLG)' }, permissions: ['leads:read', 'leads:write', 'kyc:write'],
  branchManager: MANAGER,
  // My branch (2, 27 Dec 2026).
  mobile: '9810000018', email: 'pinky.sharma@loansetu.in',
  reportsTo: { name: 'Suresh Chandra', role: 'Relationship Manager', mobile: '9810000012', email: 'suresh.chandra@loansetu.in' },
  areaManager: { name: 'Vikram Singh', role: 'Area Manager', mobile: '9810000003', email: 'vikram.singh@loansetu.in' },
  branchDetail: { address: '1st Floor, 24 Hazratganj', district: 'Lucknow', state: 'Uttar Pradesh', pincode: '226001', latitude: 26.8467, longitude: 80.9462 },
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

/** Levels of the personal, address, PAN and income fields, as the panel has them by default. A test may change `api().fields`. */
const FIELDS: Record<string, 'required' | 'optional' | 'hidden'> = {
  capture: 'required', relation: 'required', marital: 'required', mother: 'required', education: 'required', occupation: 'required', alternate: 'optional',
  household: 'required', earning: 'required', house: 'required', postOffice: 'required', years: 'required', residence: 'required', voterId: 'required',
  pan: 'optional', incomeLines: 'required', placeOfBusiness: 'optional', yearsInActivity: 'optional', workers: 'optional', seasonality: 'optional',
};

/** One document as the panel sets it up (push one to `api().extraDocs` to ask for it in onboarding). */
export const doc = (type: string, name: string, over: object = {}) => ({
  type, name, note: null as string | null, category: 'Identity', required: true, kyc: false, formats: ['JPEG', 'PNG', 'PDF'], maxSizeMb: 5, geoTagged: false, ...over,
});
const VOTER_DOCS = [
  doc('voterFront', 'Voter ID · front', { note: 'The side with the photo and EPIC number', kyc: true }),
  doc('voterBack', 'Voter ID · back', { note: 'The side with the address', kyc: true }),
];
/** What the schemes ask. */
/** Both sides of the co-applicant's and the nominee's Aadhaar card (schemes[].peopleDocuments). */
const side = (who: string, label: string, s: string) => doc(`${who}_AADHAAR_${s.toUpperCase()}`, `${label} Aadhaar (${s})`, { note: 'Cover the first 8 digits', category: 'KYC', formats: ['JPEG', 'PNG'] });
const CO_AADHAAR_DOCS = ['front', 'back'].map(s => side('CO_APPLICANT', 'Co-applicant', s));
const NOMINEE_AADHAAR_DOCS = ['front', 'back'].map(s => side('NOMINEE', 'Nominee', s));

const SCHEME_DOCS = [
  doc('BANK_PASSBOOK', 'Bank Passbook', { note: 'First page: name, account number and IFSC', category: 'Banking' }),
  doc('HOUSE_PHOTO', 'House Photo (geo-tagged)', { note: 'Front of the house', category: 'Property', required: false, formats: ['JPEG', 'PNG'], geoTagged: true }),
];

export const CONSENT_TEXTS = [
  { type: 'bureau_pull', version: 'bureau-mf-v1', title: 'Credit bureau check', text: 'I allow LoanSetu to get my credit report, only to decide on my loan.' },
  { type: 'aadhaar_ekyc', version: 'aadhaar-ekyc-v1', title: 'Aadhaar e-KYC (OTP)', text: 'I allow LoanSetu to check my identity with Aadhaar eKYC.' },
  { type: 'terms', version: 'terms-v1', title: 'Terms of use', text: 'I agree to the terms of use.' },
  { type: 'privacy', version: 'privacy-v1', title: 'Privacy notice', text: 'I agree to this privacy notice.' },
];

/** Each language has its own texts and versions. */
export const consentTexts = (language: string | null | undefined) =>
  CONSENT_TEXTS.map(t => (language === 'hi' ? { ...t, version: t.version.replace('-v1', '-hi-v1'), text: 'मैं सहमति देता/देती हूँ।' } : t));

const PINS: Record<string, { area: string; district: string; served: boolean }> = {
  '226301': { area: 'Kothi', district: 'Lucknow', served: true },
  '226001': { area: 'Hazratganj', district: 'Lucknow', served: true },
  '226010': { area: 'Gomti Nagar', district: 'Lucknow', served: true },
  '110001': { area: 'Connaught Place', district: 'New Delhi', served: false },
};

// ---------------- customer records ----------------

export interface Rec {
  id: number;
  /** Another officer's customer: `canEdit` false. */
  theirs?: boolean;
  name: string; mobile: string; gender: string; dob: string; pan: string; pin: string; village: string;
  consentAt?: string;
  consentLanguage?: string;
  aadhaarAt?: string;
  livePhoto?: { matched: boolean; score: number; pass: number; livenessPassed: boolean; takenAt: string };
  personal?: any;
  address?: any;
  otherKyc?: { voterId: string | null; pan: string | null; panVerified: boolean };
  /** An uploaded file; the credit team may accept or reject it (status, reason). */
  docs: Record<string, { fileName: string; uploadedAt: string; status?: string; reason?: string } | undefined>;
  creditCheck?: any;
  application?: { id: number; applicationNo: string; status: string };
  /** 18: the saved assessment (with result). */
  income?: any;
  ver?: Record<string, number>;
  /** 20: the saved form and its quote. */
  loan?: { form: any; quote: any };
  /** Why 19 asks to save the form again. */
  problems?: string[];
  /** The credit team's answer (sendBack, sanction, reject). */
  decision?: any;
  /** 26 / 31. */
  centerId?: number;
  groupId?: number;
  /** 38 / 39. */
  confirmedAt?: string;
  /** sha256 of the KFS the customer accepted (36 `confirmation.sha256`). */
  confirmedSha?: string;
  declined?: string;
  /** The running loan after the payout (60). */
  loanAccountId?: number;
  /** A repaid loan (75, 76): the file offers a repeat loan until it is started. */
  repaidLoanId?: number;
  /** 76 ran: the next application is cycle 2. */
  repeat?: boolean;
  /** 19 `previous`: the last loan's form for a repeat loan. */
  previous?: any;
  otpTries: number;
  aadhaarTries: number;
  verificationId?: number;
  /** Added by Aadhaar (89, 90, 5): whom the card names, and the card's address when she lives elsewhere now. */
  careOf?: { relation: string; name: string };
  byAadhaar?: boolean;
  permanent?: string;
}

/** Stages a test can seed a customer at (each one includes the ones before). */
export type Stage =
  | 'captured' | 'consented' | 'aadhaar' | 'photo' | 'personal' | 'address' | 'kyc' | 'checked'
  // Loan stages: income saved (eligible), application saved, center chosen, group Active (GRT passed).
  | 'income' | 'applied' | 'centered' | 'grouped';
const STAGES: Stage[] = ['captured', 'consented', 'aadhaar', 'photo', 'personal', 'address', 'kyc', 'checked', 'income', 'applied', 'centered', 'grouped'];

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
  if (kycMissing(r).length) return { step: 'other_kyc', screen: 'OTHER_KYC', text: 'Add Voter ID & documents', hint: `Still needed: ${kycMissing(r).join(', ')}` };
  if (!r.creditCheck || r.creditCheck.status === 'Failed') return { step: 'credit_check', screen: 'CREDIT_CHECK', text: 'Run credit check', hint: 'Bureau by Aadhaar reference and Voter ID' };
  // Declined (39): the file offers a new loan, which starts with the credit check.
  if (r.declined) return { step: 'credit_check', screen: 'CREDIT_CHECK', text: 'Start a new application', hint: 'The customer declined the last loan' };
  if (r.repaidLoanId && !r.repeat) return { step: 'repeat_loan', screen: 'REPEAT_LOAN', text: 'Start a repeat loan', hint: 'The last loan is repaid; KYC, center and group stay', loanAccountId: r.repaidLoanId } as any;
  if (r.loanAccountId) return { step: 'loan', screen: 'LOAN_ACCOUNT', text: 'Open the loan', hint: 'Instalments, payments and what is left' };
  if (r.decision?.revisedKfsRequired) return { step: 'revised_kfs', screen: 'LOAN_CONFIRMATION', text: 'Customer accepts the revised KFS', hint: 'Credit approved other terms' };
  if (r.decision?.outcome === 'SANCTIONED') return { step: 'payout_papers', screen: 'PRE_DISBURSEMENT', text: 'Get ready for the payout', hint: 'Bank account, co-applicant, agreement and the center declaration' };
  if (!r.creditCheck.eligible || r.confirmedAt || r.decision?.outcome === 'REJECTED') return null;
  if (!r.income?.result.eligible) return { step: 'income', screen: 'INCOME_ASSESSMENT', text: 'Assess household income', hint: 'Business, other income and household expenses' };
  if (!r.loan) return { step: 'application', screen: 'LOAN_APPLICATION', text: 'Fill the loan application', hint: 'Scheme, amount, co-applicant and nominee' };
  if (!r.centerId) return { step: 'center', screen: 'CENTER', text: 'Choose the village center', hint: 'Same meeting frequency as the loan' };
  if (groupOf(r)?.status !== 'Active') return { step: 'group', screen: 'GROUP', text: 'Join a group in the center', hint: 'Pledge, CGT and GRT' };
  return { step: 'confirmation', screen: 'LOAN_CONFIRMATION', text: 'Confirm the loan', hint: 'KFS, OTP and signatures' };
};

const given = (r: Rec, type: string) => !!r.docs[type] && !['rejected', 'expired'].includes(r.docs[type]!.status ?? '');
const onboardingDocs = () => [...VOTER_DOCS, ...state.extraDocs];
const docsOut = (r: Rec, list: ReturnType<typeof doc>[]) =>
  list.map((d, i) => {
    const f = r.docs[d.type];
    return f
      ? { ...d, reason: null, documentId: r.id * 10 + i, mimeType: 'image/jpeg', sizeBytes: 245760, ...f, status: f.status ?? 'uploaded' }
      : { ...d, status: 'missing', reason: null };
  });
/** What OTHER_KYC still waits for (nextAction.hint). */
const kycMissing = (r: Rec) => [
  ...(r.otherKyc?.voterId ? [] : ['Voter ID number']),
  ...(state.fields.pan === 'required' && !r.otherKyc?.pan ? ['PAN number'] : []),
  ...onboardingDocs().filter(d => d.required && !given(r, d.type)).map(d => d.name),
];

/** 90: what the test UIDAI says. A number ending 2222 lives where the branch does not serve, 4444 is too old, 6666 is this officer's first customer already. */
const aadhaarCard = (number: string) => {
  const end = number.slice(-4);
  const mine = end === '6666' ? [...state.customers.values()][0] : undefined;
  return {
    verificationId: 41,
    person: {
      name: 'Anita Yadav', dob: '14/03/1988', dobLabel: '14 Mar 1988', age: end === '4444' ? 72 : 38, gender: 'Female',
      careOf: { relation: 'Husband', name: 'Suresh Yadav' }, aadhaarLast4: end, photo: null,
      address: end === '2222'
        ? { house: 'House 42, Ward 3', village: 'Sitapur', postOffice: null, district: 'Sitapur', state: 'Uttar Pradesh', pin: '261001' }
        : { house: 'House 42, Ward 3', village: 'Rampur', postOffice: 'Kothi', district: 'Lucknow', state: 'Uttar Pradesh', pin: '226301' },
    },
    place: end === '2222' ? { served: false, message: 'Lucknow Branch does not serve PIN 261001. Where does she live now?' } : { served: true, message: null },
    problem: end === '4444' ? 'Only customers aged 18 to 60 can be added.' : null,
    customer: mine ? { id: mine.id, name: mine.name } : null,
  };
};

/** The customer file for a record: a copy, so the store (which freezes what it holds) never shares the server's objects. */
export const fileOf = (r: Rec) => JSON.parse(JSON.stringify(buildFile(r)));

const buildFile = (r: Rec) => {
  const next = screenOf(r);
  const profileDone = !!(r.personal && r.address && !kycMissing(r).length);
  const flags = [
    true, !!r.consentAt, !!(r.aadhaarAt && r.livePhoto?.matched), profileDone, !!r.creditCheck && r.creditCheck.status !== 'Failed',
    !!r.income?.result.eligible, !!r.loan, !!r.centerId, groupOf(r)?.status === 'Active', !!r.confirmedAt,
  ];
  const firstOpen = flags.indexOf(false);
  const stepStatus = (i: number) =>
    flags[i] ? 'done' : i === firstOpen ? (i === 4 && r.creditCheck && !r.creditCheck.eligible ? 'failed' : 'current') : 'pending';
  const steps = [
    r.byAadhaar ? ['captured', 'Aadhaar', 'Aadhaar verified', NOW] : ['captured', 'Captured', 'Customer captured', NOW],
    ['mobile_consent', 'Mobile OTP', 'Mobile OTP & consent', r.consentAt],
    r.byAadhaar ? ['aadhaar_photo', 'Photo', 'Live photo', null] : ['aadhaar_photo', 'Aadhaar & photo', 'Aadhaar KYC & live photo', r.aadhaarAt],
    ['profile', 'Profile', 'Profile · personal, address, Voter ID, documents', null],
    ['credit_check', 'Credit check', 'Credit bureau check', null],
    ['income', 'Income', 'Household income assessment', null],
    ['application', 'Apply', 'Loan application', null],
    ['center', 'Center', 'Village center', null],
    ['group', 'Group', 'Group · pledge, CGT, GRT', null],
    ['confirmation', 'Confirm', 'Loan confirmation · KFS, OTP, signatures', null],
  ].map(([key, label, title, at], i) => {
    const status = r.creditCheck && !r.creditCheck.eligible && key === 'credit_check' ? 'failed' : stepStatus(i);
    return { key, label, title, status, at: status === 'done' ? at ?? null : null };
  });
  const doneCount = flags.filter(Boolean).length;
  return {
    customer: {
      id: r.id, customerNo: `CUS-${String(r.id).padStart(6, '0')}`, name: r.name, mobile: r.mobile, gender: r.gender,
      dob: r.dob, dobLabel: dobLabel(r.dob), age: age(r.dob), pan: r.pan || null, pin: r.pin, village: r.village,
      branch: 'Lucknow Branch', officer: r.theirs ? 'Ravi Kumar' : USER.name, canEdit: !r.theirs, capturedAt: NOW, kycStatus: r.aadhaarAt ? 'VERIFIED' : 'PENDING',
      locked: { mobile: !!r.consentAt, nameAndDob: !!r.aadhaarAt, ids: !!r.creditCheck, pan: !!r.application && r.application.status !== 'Draft' },
      addressLock: addressLock(r),
    },
    steps,
    doneCount,
    totalSteps: 10,
    progress: `${doneCount} of 10 steps done`,
    nextAction: next,
    eligibilityStatus: r.creditCheck ? (r.creditCheck.eligible ? 'Eligible' : 'Not Eligible') : 'Pending',
    consent: r.consentAt
      ? { verifiedAt: r.consentAt, language: r.consentLanguage ?? 'en', items: CONSENT_TEXTS.map(t => ({ type: t.type, version: t.version, givenAt: r.consentAt, readAloud: false })) }
      : null,
    aadhaar: r.aadhaarAt
      ? {
          verifiedAt: r.aadhaarAt, aadhaarLast4: AADHAAR.slice(-4), mode: 'OTP', name: r.name.toUpperCase(), dob: r.dob,
          gender: r.gender.charAt(0), careOf: r.careOf ?? null, address: `Ward 6, House 112, ${r.village}, Kothi, Lucknow ${r.pin}`, hasPhoto: true,
        }
      : null,
    livePhoto: r.livePhoto ?? null,
    personal: r.personal ?? null,
    address: r.address
      ? r.address
      : r.aadhaarAt
        ? { house: 'Ward 6, House 112', village: r.village, postOffice: 'Kothi', district: 'Lucknow', pin: r.pin, state: 'Uttar Pradesh', years: null, residence: null, sameAsCurrent: !r.permanent, permanent: r.permanent ?? null, fromAadhaar: true, permanentFromAadhaar: !!r.permanent, saved: false }
        : null,
    otherKyc: r.otherKyc ?? null,
    documents: docsOut(r, onboardingDocs()),
    loanDocuments: r.loan ? docsOut(r, SCHEME_DOCS) : null,
    fields: state.fields,
    creditCheck: r.creditCheck ?? null,
    income: r.income ?? null,
    versions: versionsOf(r),
    // Who did what, oldest first; a line without `at` is still to come.
    trail: r.application
      ? [
          { key: 'filed', title: 'Customer onboarded', role: 'Field officer', by: USER.name, at: NOW },
          ...(r.decision?.outcome === 'SENT_BACK' ? [{ key: 'returned', title: 'Sent back', role: 'Credit team', by: 'Amit Joshi', at: NOW, note: r.decision.reason }] : []),
          { key: 'credit', title: 'Credit decision', role: 'Credit team', by: null, at: null },
        ]
      : null,
    application: r.declined || r.decision?.outcome === 'REJECTED' ? null : r.application ? { ...r.application, cycle: r.repeat ? 2 : 1, repeat: !!r.repeat } : null,
    loanApplication: r.loan && !r.declined ? { ...savedForm(r), instalment: r.loan.quote.instalment } : null,
    center: r.centerId ? { id: r.centerId, name: state.centers.get(r.centerId)?.name, meetingFrequency: state.centers.get(r.centerId)?.meetingFrequency } : null,
    group: r.groupId ? { id: r.groupId, name: state.groups.get(r.groupId)?.name, status: state.groups.get(r.groupId)?.status } : null,
    confirmation: r.confirmedAt ? { acceptedAt: r.confirmedAt } : null,
    loanAccountId: r.loanAccountId ?? null,
    decision: r.declined ? { outcome: 'DECLINED', applicationNo: r.application?.applicationNo, at: NOW, by: null, reason: 'Instalment too high' } : r.decision?.fixes
      // A rejected paper is a fix of its own, with the reason of the rejection.
      ? { ...r.decision, fixes: [...r.decision.fixes, ...docsOut(r, SCHEME_DOCS).filter(d => d.status === 'rejected').map(d => ({ code: 'DOCUMENT', type: d.type, title: d.name, screen: 'LOAN_APPLICATION', required: true, done: false, at: null, note: d.reason }))] }
      : r.decision ?? null,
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
  /** This phone at the branch (25 Dec 2026): only an approved phone gets a token. */
  phone: 'approved' | 'none' | 'pending' | 'rejected' | 'other' | 'blocked';
  registerTokens: Set<string>;
  /** Next live photo does not match (one-shot). */
  faceMismatchNext: boolean;
  /** 89, 90: the open Aadhaar check of a new customer. */
  newAadhaar: { id: number; number: string; tries: number; verified: boolean } | null;
  /** Next call to this path answers with this (one-shot), e.g. a 500 or a network error. */
  failNext: Map<string, Reply | 'network'>;
  /** The request is handled and saved, then the answer is lost on the way ("METHOD /path", once). */
  loseNext: Set<string>;
  /** Idempotency-Key of every saved record -> the id it answered with. */
  saved: Map<string, number>;
  centers: Map<number, any>;
  groups: Map<number, any>;
  nextCenterId: number;
  nextGroupId: number;
  /** Panel settings: field levels, more onboarding documents, the schemes. */
  fields: Record<string, 'required' | 'optional' | 'hidden'>;
  /** `schemes` of the lookups (3): not empty = the scheme is asked on the first step (28 Dec 2026). */
  lookupSchemes: { id: number; name: string; fields?: Record<string, string> }[];
  /** 94. null: a server without the menu (404), so everybody gets the agent's Home as before. */
  menu: { home: 'FIELD' | 'BRANCH'; tabs: string[]; groups: unknown[]; buttons: string[]; permissions: string[] } | null;
  extraDocs: ReturnType<typeof doc>[];
  schemes: any[];
  /** Pairs of customers who cannot be in one group (same household). */
  clashes: [number, number][];
}
let state: State;
export const calls: { method: string; path: string; body: any; auth?: string; query?: string; form?: Record<string, any>; key?: string; baseVersion?: string }[] = [];

export const reset = () => {
  resetMoney();
  state = {
    customers: new Map(), nextId: 1649, tokens: new Set(), changeTokens: new Set(), loginMisses: 0, phone: 'approved', registerTokens: new Set(), faceMismatchNext: false, newAadhaar: null, failNext: new Map(), loseNext: new Set(), saved: new Map(),
    centers: new Map(), groups: new Map(), nextCenterId: 1, nextGroupId: 1,
    fields: { ...FIELDS }, extraDocs: [], schemes: JSON.parse(JSON.stringify(SCHEMES)), clashes: [], lookupSchemes: [], menu: null,
  };
  calls.length = 0;
};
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
  if (at >= 8) saveIncome(r, INCOME_BODY);
  if (at >= 9) {
    saveLoan(r, APPLICATION_BODY);
    r.docs.BANK_PASSBOOK = { fileName: 'passbook.jpg', uploadedAt: NOW };
  }
  if (at >= 10) r.centerId = seedCenter().id;
  if (at >= 11) {
    const g = seedGroup(r.centerId!, [r.id]);
    g.status = 'Active';
    g.code = 'JAB-C01-G01';
  }
  return r;
};

// ---------------- income, application, center, group, confirmation (17 to 39) ----------------

export const INCOME_LOOKUPS = {
  categories: ['Agriculture', 'Manufacturing', 'Trading', 'Service', 'Salary'],
  relations: [
    { code: 'SPOUSE', label: 'Husband / wife', counted: true }, { code: 'SON', label: 'Son', counted: true }, { code: 'DAUGHTER', label: 'Daughter', counted: true },
    { code: 'FATHER', label: 'Father', counted: false }, { code: 'OTHER', label: 'Other', counted: false },
  ],
  maxMembers: 5,
  activityTypes: [{ code: 'CROP_DAIRY', label: 'Crop farming + dairy' }, { code: 'DAIRY', label: 'Dairy' }, { code: 'KIRANA', label: 'Kirana / trading' }, { code: 'TAILORING', label: 'Tailoring / service' }],
  placesOfBusiness: [{ code: 'HOME', label: 'At home' }, { code: 'FIELD', label: 'Farm / field' }, { code: 'SHOP', label: 'Own shop' }],
  seasonality: [{ code: 'STEADY', label: 'Steady through the year' }, { code: 'SEASONAL_2', label: 'Seasonal (2 crops / yr)' }],
  businessIncome: ['KHARIF_SALE', 'RABI_SALE', 'MILK_LIVESTOCK', 'VEG_OTHER', 'SALES'].map(code => ({ code, label: code })),
  businessExpenses: ['SEEDS_FERT', 'IRRIGATION', 'HIRED_LABOUR', 'CATTLE_FEED', 'LAND_LEASE', 'TRANSPORT_MANDI', 'RAW_MATERIAL', 'SHOP_RENT'].map(code => ({ code, label: code })),
  otherIncome: ['SPOUSE_EARNINGS', 'REMITTANCE', 'PENSION_SCHEMES', 'RENTAL_OTHER'].map(code => ({ code, label: code })),
  householdExpenses: ['FOOD', 'EDUCATION', 'HEALTH', 'RENT_UTILITIES', 'TRANSPORT', 'FESTIVALS', 'OTHER_EXP', 'INSURANCE_SAVINGS'].map(code => ({ code, label: code })),
  periods: ['DAY', 'WEEK', 'MONTH', 'SEASON', 'YEAR'],
};
(LOOKUPS as any).income = INCOME_LOOKUPS;

export const INCOME_BODY = {
  activities: [{ category: 'Agriculture', activityType: 'DAIRY', yearsInActivity: 6, placeOfBusiness: 'HOME', workers: 2, seasonality: 'STEADY', lines: [
    { item: 'MILK_LIVESTOCK', amount: 9250, period: 'MONTH' }, { item: 'CATTLE_FEED', amount: 4600, period: 'MONTH' },
  ] }],
  otherIncome: { SPOUSE_EARNINGS: 10000 },
  householdExpenses: { FOOD: 6000, EDUCATION: 1500, HEALTH: 700, OTHER_EXP: 1000 },
  declaredOtherEmi: 0,
};

const SCHEME_FIELDS = {
  coApplicant: 'required', nominee: 'required', 'utilisation.assetOrActivity': 'required', 'utilisation.quotationAmount': 'required',
  'utilisation.ownContribution': 'optional', 'utilisation.supplierName': 'optional', 'utilisation.expectedExtraIncome': 'hidden',
  'coApplicant.mobile': 'optional', 'coApplicant.occupation': 'optional', 'nominee.mobile': 'hidden',
  'coApplicant.aadhaar': 'optional', 'nominee.aadhaar': 'optional',
};
const NO_USE = Object.fromEntries(Object.keys(SCHEME_FIELDS).filter(k => k.startsWith('utilisation')).map(k => [k, 'hidden']));

export const SCHEMES = [
  { id: 1, code: 'MF_INCOME_GEN', name: 'Income Generation', minAmount: 10000, amountStep: 1000, tenures: [12, 18, 24], frequencies: ['WEEKLY', 'FORTNIGHTLY', 'MONTHLY'], purposes: ['Dairy – buffalo', 'Kirana / small shop', 'Tailoring'], interestRate: 24, insurancePercent: 1.5, insuranceAmount: null, startsOn: null, fields: SCHEME_FIELDS },
  { id: 3, code: 'MF_EMERGENCY', name: 'Emergency', minAmount: 2000, amountStep: 1000, tenures: [6, 9, 12], frequencies: ['WEEKLY', 'FORTNIGHTLY', 'MONTHLY'], purposes: ['Medical emergency'], interestRate: 24, insurancePercent: 1.5, insuranceAmount: null, startsOn: null, fields: { ...SCHEME_FIELDS, ...NO_USE } },
];

export const APPLICATION_BODY = {
  productId: 1, amount: 30000, tenureMonths: 12, frequency: 'WEEKLY', purpose: 'Dairy – buffalo', insurance: true,
  coApplicant: { name: 'Ramesh Yadav', relation: 'HUSBAND', dob: '01/01/1985', mobile: '' },
  nominee: { sameAsCoApplicant: true },
  utilisation: { assetOrActivity: 'Murrah buffalo, 1 no.', quotationAmount: 60000, ownContribution: 10000 },
};

export const VILLAGES = [
  { id: 8, name: 'Jabrauli', pincode: '226301', block: 'Mohanlalganj', district: 'Lucknow' },
  { id: 12, name: 'Banthra', pincode: '226401', block: 'Sarojini Nagar', district: 'Lucknow' },
];

export const LOAN_CONSENTS = [
  { type: 'kfs_explained', version: 'mf-kfs-explained-v1', title: 'KFS read and explained', text: 'The Key Fact Statement was read and explained to me.' },
  { type: 'bureau_reporting', version: 'mf-bureau-reporting-v1', title: 'Credit bureau checks and reporting', text: 'I agree that LoanSetu reports this loan to credit bureaus.' },
  { type: 'joint_liability', version: 'mf-joint-liability-v1', title: 'Joint liability with my group', text: 'I accept joint liability with my group members.' },
];

const BUREAU_EMI = 1250;
const PERIOD_PER_MONTH: Record<string, (times?: number) => number> = {
  DAY: t => (t ?? 300) / 12, WEEK: () => 52 / 12, MONTH: () => 1, SEASON: t => (t ?? 1) / 12, YEAR: () => 1 / 12,
};
const monthly = (l: any) => Math.round(l.amount * PERIOD_PER_MONTH[l.period ?? 'MONTH'](l.timesPerYear));
const EXPENSE_CODES = new Set(INCOME_LOOKUPS.businessExpenses.map(o => o.code));
const sum = (o: Record<string, number> = {}) => Object.values(o).reduce((a, b) => a + (Number(b) || 0), 0);

/** Simplified 18: same rules and codes as the server, not its exact maths. */
const saveIncome = (r: Rec, body: any) => {
  const lines = body.activities.flatMap((a: any) => a.lines);
  const net = lines.reduce((t: number, l: any) => t + (EXPENSE_CODES.has(l.item) ? -monthly(l) : monthly(l)), 0);
  // Only a husband or wife and unmarried children count; the rest is recorded.
  const earner = (e: any) => ({ ...e, counted: e.relation === 'SPOUSE' || (['SON', 'DAUGHTER'].includes(e.relation) && e.unmarried === true) });
  const members = (body.members ?? []).map(earner);
  const coApplicant = body.coApplicant ? earner(body.coApplicant) : null;
  const counted = (e: any) => (e?.counted ? e.monthlyIncome : 0);
  const other = sum(body.otherIncome) + members.reduce((t: number, m: any) => t + counted(m), 0);
  const income = net + counted(coApplicant) + other;
  const expenses = sum(body.householdExpenses);
  const obligation = BUREAU_EMI + (body.declaredOtherEmi ?? 0);
  const surplus = income - expenses - obligation;
  const annual = income * 12;
  const maxInst = Math.max(0, Math.floor(Math.min(income * 0.5 - obligation, surplus / 2)));
  const eligibleLoanAmount = Math.min(200000, Math.floor((maxInst * 18) / 1000) * 1000);
  const failedRules = [
    annual > 300000 && { code: 'HOUSEHOLD_INCOME_ABOVE_CAP', message: 'Annual household income is above ₹3,00,000' },
    obligation > income * 0.5 && { code: 'OBLIGATION_ABOVE_CAP', message: 'Existing repayments are above 50 % of the income' },
    surplus <= 0 && { code: 'NO_SURPLUS', message: 'Nothing is left at the end of the month' },
  ].filter(Boolean);
  if (!failedRules.length && eligibleLoanAmount < 10000) failedRules.push({ code: 'ELIGIBLE_BELOW_MINIMUM', message: 'The income does not reach any scheme minimum' });
  r.income = {
    version: (r.income?.version ?? 0) + 1, assessedAt: NOW, assessedBy: USER.name,
    activities: body.activities, members, coApplicant, otherIncome: body.otherIncome ?? {}, householdExpenses: body.householdExpenses, declaredOtherEmi: body.declaredOtherEmi ?? 0,
    result: {
      netBusinessIncome: net, coApplicantIncome: counted(coApplicant), otherHouseholdIncome: other, householdIncomeMonthly: income, householdExpenses: expenses,
      existingObligationMonthly: BUREAU_EMI, declaredOtherEmi: body.declaredOtherEmi ?? 0, monthlySurplus: surplus,
      annualHouseholdIncome: annual, incomeCap: 300000, incomeCapOk: annual <= 300000,
      obligationRatioPercent: income ? Math.round((obligation / income) * 10000) / 100 : null, obligationCapPercent: 50, obligationCapOk: obligation <= income * 0.5,
      surplusOk: surplus > 0, maxAffordableInstalment: maxInst, eligibleLoanAmount, eligible: !failedRules.length, failedRules,
      products: state.schemes.map(sc => ({ id: sc.id, code: sc.code, name: sc.name, tenureMonths: Math.max(...sc.tenures), eligibleAmount: failedRules.length ? 0 : eligibleLoanAmount })),
    },
  };
};

const quoteOf = (form: any) => {
  const perYear = form.frequency === 'WEEKLY' ? 52 : form.frequency === 'FORTNIGHTLY' ? 26 : 12;
  const instalments = Math.round((perYear * form.tenureMonths) / 12);
  const totalInterest = Math.round(form.amount * 0.24 * (form.tenureMonths / 12) * 0.55);
  const instalment = Math.ceil((form.amount + totalInterest) / instalments);
  return {
    amount: form.amount, tenureMonths: form.tenureMonths, frequency: form.frequency,
    instalmentLabel: `${form.frequency[0]}${form.frequency.slice(1).toLowerCase()} instalment`, instalment, instalments, lastInstalment: instalment - 4,
    monthlyEquivalent: Math.round((instalment * perYear) / 12), roi: 24, totalInterest, totalRepayable: form.amount + totalInterest,
    feeLines: [{ name: 'Processing fee', base: 300, gst: 54, total: 354, optional: false }], totalFees: 354, netDisbursal: form.amount - 354, apr: 29.6,
    schedule: [{ no: 1, instalment, principal: instalment - 100, interest: 100, balance: form.amount - (instalment - 100) }],
  };
};
const saveLoan = (r: Rec, form: any) => {
  const before = r.loan?.form.coApplicant;
  r.loan = { form: JSON.parse(JSON.stringify(form)), quote: quoteOf(form) };
  // A blank mobile keeps the saved own number, unless the borrower's is asked for.
  const co = r.loan.form.coApplicant;
  if (co && !co.mobile && before?.mobile && !co.sharesBorrowerMobile) co.mobile = before.mobile;
  r.problems = undefined;
};

const iso = (d?: string) => (d ? d.split('/').reverse().join('-') : null);
/** 19 `form`: ISO dates and masked mobiles, as the server gives it back. */
const savedForm = (r: Rec) => {
  const f = r.loan!.form;
  const co = f.coApplicant;
  const n = f.nominee;
  return {
    ...f, purposeNote: f.purposeNote ?? null, insurance: !!f.insurance || (!!f.insuranceCover && f.insuranceCover !== 'NONE'), insuranceCover: f.insuranceCover ?? (f.insurance ? 'SINGLE' : 'NONE'), borrowerMobile: masked(r.mobile),
    coApplicant: co ? { name: co.name, relation: co.relation, dob: iso(co.dob), mobile: co.mobile ? masked(co.mobile) : null, sharesBorrowerMobile: !co.mobile, occupation: co.occupation ?? null } : null,
    nominee: !n ? null : n.sameAsCoApplicant !== false
      ? { sameAsCoApplicant: true, name: co?.name, relation: co?.relation, dob: iso(co?.dob), mobile: null }
      : { ...n, dob: iso(n.dob), mobile: n.mobile ? masked(n.mobile) : null },
    utilisation: f.utilisation ? { assetOrActivity: null, quotationAmount: null, ownContribution: null, supplierName: null, expectedExtraIncome: null, ...f.utilisation } : null,
  };
};

const centerOut = (c: any) => ({
  ...c,
  schedule: `Wednesday · ${c.meetingTime} · ${c.meetingFrequency[0]}${c.meetingFrequency.slice(1).toLowerCase()}`,
  groupCount: [...state.groups.values()].filter(g => g.centerId === c.id).length,
  memberCount: [...state.customers.values()].filter(x => x.centerId === c.id).length,
  nextMeeting: c.nextMeeting ?? { date: '2026-12-16', time: c.meetingTime },
  groups: [...state.groups.values()].filter(g => g.centerId === c.id).map(g => ({ id: g.id, code: g.code, name: g.name, status: g.status, memberCount: g.memberIds.length })),
});

/** A center of this agent (stage 'centered' seeds one). */
export const seedCenter = (over: Partial<any> = {}) => {
  const id = state.nextCenterId++;
  const v = VILLAGES.find(x => x.id === (over.villageId ?? 8)) ?? VILLAGES[0];
  const c = {
    id, code: `${v.name.slice(0, 3).toUpperCase()}-C0${id}`, name: over.name ?? `${v.name} Mahila`, status: 'Forming',
    village: { id: v.id, name: v.name, pin: v.pincode }, meetingPlace: 'Panchayat bhawan', meetingFrequency: 'WEEKLY', meetingDay: 3, meetingTime: '10:00',
    distanceFromBranchKm: 8, farFromBranch: false, officer: { id: USER.id, name: USER.name }, ...over,
  };
  state.centers.set(id, c);
  return c;
};

const CHECK_KEYS = ['relatives', 'distance', 'household', 'pledge', 'frequency', 'size_roles', 'kyc_cb'];
const groupOut = (g: any) => {
  const members = g.memberIds.map((id: number) => {
    const r = state.customers.get(id)!;
    return {
      customerId: id, name: r.name,
      amount: r.loan?.form.amount ?? 0, frequency: r.loan?.form.frequency ?? 'WEEKLY', pledgeSigned: g.pledges[id] ?? null, distanceM: 120,
      application: r.application ?? null,
      verify: [
        { key: 'aadhaar', label: 'Aadhaar KYC', status: 'passed', detail: null, screen: null },
        { key: 'credit', label: 'Credit check', status: 'warning', detail: 'Report older than 30 days', screen: 'CREDIT_CHECK' },
      ],
    };
  });
  const sized = members.length >= 4 && members.length <= 10; // 28 Dec 2026: no leader, no secretary
  const signed = Object.keys(g.pledges).length;
  // 28 Dec 2026: a pledge switched off on the panel is no check and no step.
  const pledgeMode = g.pledgeMode ?? 'REQUIRED';
  const checks = CHECK_KEYS.filter(key => key !== 'pledge' || pledgeMode !== 'HIDDEN').map(key => ({
    key, label: key,
    status: key === 'relatives' ? (g.noRelativesAttested ? 'passed' : 'pending') : key === 'size_roles' ? (sized ? 'passed' : 'pending') : key === 'pledge' ? (signed && signed === members.length ? 'passed' : 'pending') : 'passed',
    detail: '',
  }));
  const nextKey =
    g.status === 'Active' ? 'done'
    : g.status === 'GRT requested' ? 'wait_grt'
    : members.length < 4 ? 'add_members'
    : checks.some(c => c.status !== 'passed' && c.key !== 'pledge') ? 'fix_checks'
    : signed < members.length && pledgeMode === 'REQUIRED' ? 'pledge'
    : g.cgtDone < 3 && (g.cgtMode ?? 'REQUIRED') === 'REQUIRED' ? 'cgt'
    : 'request_grt';
  return {
    id: g.id, code: g.code, name: g.name, status: g.status, statusText: g.status, center: { id: g.centerId, name: state.centers.get(g.centerId)?.name, officer: state.centers.get(g.centerId)?.officer ?? null },
    size: { min: 4, max: 10, members: members.length }, members, checks, noRelativesAttested: g.noRelativesAttested,
    pledge: { version: 'pledge-v1', text: { en: 'We stand together for each other’s loans.', hi: 'हम एक दूसरे के ऋण के लिए साथ खड़े हैं।' }, signed, total: members.length, ...(g.pledgeMode ? { mode: g.pledgeMode } : {}) },
    cgt: { ...(g.cgtMode ? { mode: g.cgtMode } : {}), sessions: g.sessions, done: g.cgtDone, next: g.cgtDone < 3 ? g.cgtDone + 1 : null, topics: [{ code: 'JLG', label: 'Joint liability' }, { code: 'RATES', label: 'Interest and fees' }], minMinutes: 45, grtDueBy: g.cgtDone >= 3 ? '2026-12-28' : null },
    grt: g.status === 'GRT requested' || g.status === 'Active' ? { attempt: 1, status: g.status === 'Active' ? 'Passed' : 'Requested', proposedFor: g.grtFor } : null,
    nextAction: { key: nextKey, text: nextKey.replace('_', ' '), ...(nextKey === 'wait_grt' ? { waitingOn: 'branch_manager' } : {}) },
  };
};

/** A group in a center with these members (stage 'grouped' seeds an Active one). */
export const seedGroup = (centerId: number, memberIds: number[] = [], over: Partial<any> = {}) => {
  const g: any = { id: state.nextGroupId++, centerId, code: null, name: 'Durga Mahila', status: 'Forming', memberIds: [...memberIds], noRelativesAttested: false, pledges: {} as Record<number, any>, cgtDone: 0, sessions: [] as any[], grtFor: null, ...over };
  state.groups.set(g.id, g);
  memberIds.forEach(id => {
    const r = state.customers.get(id);
    if (r) {
      r.groupId = g.id;
      r.centerId = centerId;
    }
  });
  return g;
};

/** The Branch Manager passes the GRT on the web panel. */
export const passGrt = (groupId: number) => {
  const g = state.groups.get(groupId)!;
  g.status = 'Active';
  g.code = `${state.centers.get(g.centerId)?.code}-G0${g.id}`;
};

const groupOf = (r: Rec) => (r.groupId ? state.groups.get(r.groupId) : undefined);

/** Credit sends the application back to the agent: a Draft again, to confirm again. */
export const sendBack = (r: Rec, reason: string) => {
  r.decision = {
    outcome: 'SENT_BACK', applicationNo: r.application!.applicationNo, at: NOW, by: 'Amit Joshi', reason,
    fixes: [
      { code: 'INCOME', title: 'Household income', screen: 'INCOME_ASSESSMENT', required: true, done: false, at: null, note: null },
      { code: 'APPLICATION', title: 'Loan application', screen: 'LOAN_APPLICATION', required: true, done: true, at: NOW, note: null },
    ],
  };
  r.application = { ...r.application!, status: 'Draft' };
  r.confirmedAt = undefined;
};
/** Credit sanctions the loan, for less when `amount` is given (then the customer accepts a revised KFS). */
export const sanction = (r: Rec, amount?: number) => {
  const f = r.loan!.form;
  const terms = { ...f, amount: amount ?? f.amount };
  r.application = { ...r.application!, status: 'Sanctioned' };
  r.decision = {
    outcome: 'SANCTIONED', applicationNo: r.application!.applicationNo, at: NOW, by: 'Amit Joshi', reason: null, requestedAmount: f.amount, requestedTenureMonths: f.tenureMonths,
    sanctioned: { amount: terms.amount, tenureMonths: f.tenureMonths, interestRate: 24, instalment: quoteOf(terms).instalment, validUntil: '2027-01-19' },
    conditions: [{ id: 1, text: 'Show the animal after purchase', stage: 'After payout', status: 'Open' }], revisedKfsRequired: amount !== undefined,
  };
};
export const reject = (r: Rec, reason: string) => {
  r.decision = { outcome: 'REJECTED', applicationNo: r.application!.applicationNo, at: NOW, by: null, reason, newApplicationAfter: '2027-01-19T06:39:21.444Z' };
};

const confirmationOf = (r: Rec, language: string) => {
  const revised = !!r.decision?.revisedKfsRequired;
  const errors = [
    !r.income?.result.eligible && { stage: 'income', screen: 'INCOME_ASSESSMENT', message: 'Assess the household income' },
    !r.loan && { stage: 'application', screen: 'LOAN_APPLICATION', message: 'Fill the loan application' },
    !r.centerId && { stage: 'center', screen: 'CENTER', message: 'Choose the village center' },
    ...docsOut(r, SCHEME_DOCS).filter(d => d.required && !given(r, d.type)).map(d => ({ stage: 'documents', screen: 'LOAN_APPLICATION', message: `${d.name} is ${d.status}` })),
    ...(r.problems ?? []).map(message => ({ stage: 'application', screen: 'LOAN_APPLICATION', message })),
    groupOf(r)?.status !== 'Active' && { stage: 'group', screen: 'GROUP', message: 'Join a group in the center' },
  ].filter(Boolean) as { stage: string; screen: string; message: string }[];
  const form = r.loan ? { ...r.loan.form, ...(revised ? { amount: r.decision.sanctioned.amount } : {}) } : null;
  const q = form ? quoteOf(form) : null;
  const co = form?.coApplicant ? { name: form.coApplicant.name, relation: 'Husband' } : null;
  return {
    customerId: r.id, application: r.application, ready: !errors.length && (!r.confirmedAt || revised), errors,
    // One per instalment of kfs.schedule; the first one is moved by a holiday.
    dueDates: q ? q.schedule.map(() => ({ date: '2027-01-07', movedFrom: '2027-01-06' })) : [],
    revised: revised ? { askedAmount: r.loan!.form.amount, askedTenureMonths: form.tenureMonths, amount: form.amount, tenureMonths: form.tenureMonths } : null,
    kfs: q
      ? {
          sha256: `sha-${q.amount}-${q.tenureMonths}-${language}`, language, coApplicant: co, nominee: co,
          loan: {
            productName: state.schemes.find(x => x.id === form.productId)?.name, amount: q.amount, tenureMonths: q.tenureMonths, frequency: q.frequency, interestRate: q.roi,
            instalmentLabel: q.instalmentLabel, instalment: q.instalment, instalments: q.instalments, lastInstalment: q.lastInstalment,
            totalInterest: q.totalInterest, totalRepayable: q.totalRepayable, firstDueDate: '2026-12-30',
          },
          fees: { lines: q.feeLines, totalFees: q.totalFees, insurancePremium: 0 }, netDisbursal: q.netDisbursal, apr: q.apr,
          prepaymentCharges: 'Nil', penalCharges: 'Nil', coolingOffDays: 3,
          grievance: { officer: 'Grievance Redressal Officer', phone: '18001234567', email: 'grievance@loansetu.in' }, schedule: q.schedule,
        }
      : null,
    kfsText: q
      ? {
          language, version: `mf-kfs-text-${language}-v1`, title: language === 'hi' ? 'मुख्य तथ्य विवरण (KFS)' : 'Key Fact Statement', notice: null,
          sections: [{ title: language === 'hi' ? 'ऋण' : 'Lender and loan', rows: [{ label: language === 'hi' ? 'ऋण की राशि' : 'Loan amount', value: `₹${q.amount.toLocaleString('en-IN')}.00`, strong: true }] }],
          schedule: { title: language === 'hi' ? 'किस्तों की सूची' : 'Repayment schedule', columns: ['No.', 'Instalment', 'Principal', 'Interest', 'Balance'], dueColumn: 'Due on' },
        }
      : null,
    sentBack: r.decision?.outcome === 'SENT_BACK' ? { reason: r.decision.reason, at: NOW } : null,
    consents: LOAN_CONSENTS, borrower: { name: r.name, mobile: masked(r.mobile) }, coApplicant: co,
    languages: [{ value: 'en', label: 'English' }, { value: 'hi', label: 'Hindi' }],
    declineReasons: [{ code: 'INSTALMENT_TOO_HIGH', label: 'Instalment too high' }, { code: 'CHANGED_MIND', label: 'Changed mind' }, { code: 'OTHER', label: 'Other' }],
    confirmation: r.confirmedAt ? { acceptedAt: r.confirmedAt, language, sha256: r.confirmedSha, docLink: { url: 'https://kfs.test/1', expiresAt: '2026-12-27T13:42:18.000Z' } } : null,
  };
};

/** A valid session token the tests can install without going through Login. */
export const issueToken = () => {
  const t = `tok-${state.tokens.size + 1}`;
  state.tokens.add(t);
  return t;
};

const runBureau = (r: Rec) => {
  const b = BUREAU[r.otherKyc!.voterId!] ?? { eligible: true, score: 742, lenders: 1, outstanding: 14000 };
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
  if (r.declined) {
    // A new loan after a declined one.
    r.declined = undefined;
    r.loan = undefined;
    r.confirmedAt = undefined;
    r.application = undefined;
  }
  if (b.eligible && !r.application) r.application = { id: 1228 + r.id, applicationNo: `APP-26-0${1228 + r.id}`, status: 'Draft' };
};

const err = (status: number, code: string, error: string, extra: object = {}): Reply => [status, { error, code, ...extra }];
const masked = (m: string) => `XXXXXX${m.slice(-4)}`;

/** The version of each form: it changes with every save of it, by anyone. */
const SECTIONS = ['personal', 'address', 'ids', 'income'] as const;
const versionsOf = (r: Rec) => Object.fromEntries(SECTIONS.map(s => [s, `${s}-v${r.ver?.[s] ?? 0}`]));
/** Someone else (the branch, on the web panel) saved this form meanwhile. */
export const changedElsewhere = (r: Rec, section: (typeof SECTIONS)[number]) => {
  r.ver = { ...r.ver, [section]: (r.ver?.[section] ?? 0) + 1 };
};

/** The address can be corrected until the loan goes to credit (the real server: or until the GRT is requested). */
const addressLock = (r: Rec) => (r.application && r.application.status !== 'Draft' ? 'The loan is with the credit team: the address can no longer change.' : null);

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
    center: r.centerId ? { id: r.centerId, name: state.centers.get(r.centerId)?.name ?? 'Center' } : null,
  };
};

const handle = (method: string, path: string, query: URLSearchParams, body: any, auth: string | undefined): Reply => {
  const route = `${method} ${path}`;
  const authed = () => !!auth && state.tokens.has(auth.replace('Bearer ', ''));

  // -------- auth (1, change-password, 2, logout) --------
  if (route === 'POST /mobile/auth/login') {
    if (state.loginMisses >= 3) return err(429, 'RATE_LIMITED', 'Too many wrong passwords. Try again in 15 minutes.', { retryAfterSec: 900 });
    const who = body.staffId ?? body.mobile;
    if ((who === NEW_AGENT.staffId || who === NEW_AGENT.mobile) && body.password === NEW_AGENT.password) {
      const t = 'chg-1';
      state.changeTokens.add(t);
      return [200, { passwordChangeRequired: true, changeToken: t }];
    }
    if ((who !== AGENT.staffId && who !== AGENT.mobile) || body.password !== AGENT.password) {
      state.loginMisses += 1;
      if (state.loginMisses >= 3) return err(429, 'RATE_LIMITED', 'Too many wrong passwords. Try again in 15 minutes.', { retryAfterSec: 900 });
      return err(401, 'INVALID_CREDENTIALS', 'Staff ID or password is incorrect', { attemptsLeft: 3 - state.loginMisses });
    }
    state.loginMisses = 0;
    // The password is right; the phone must be approved too.
    if (state.phone === 'none') return err(403, 'NOT_REGISTERED', 'This phone is not registered for you yet.');
    if (state.phone === 'pending') return err(403, 'DEVICE_PENDING', 'This phone is waiting for your Branch Manager.', { requestedAt: NOW, branchManager: MANAGER });
    if (state.phone === 'rejected') return err(403, 'DEVICE_REJECTED', 'Your Branch Manager did not approve this phone.', { rejectReason: 'Not the office phone' });
    if (state.phone === 'other') return err(409, 'DEVICE_OTHER', 'You are logged in on another phone.', { device: { name: 'Redmi Note 12', since: NOW, waiting: false }, changeToken: 'dev-1' });
    if (state.phone === 'blocked') return err(403, 'AGENT_BLOCKED', 'Your login is stopped by the branch.', { blockReason: 'Cash not deposited', until: null, branchManager: MANAGER });
    return [200, { token: issueToken(), user: USER }];
  }

  // -------- this phone's registration (79 to 83), forgotten password (84 to 86) --------
  const staff = { staffId: AGENT.staffId, name: USER.name, branch: 'Lucknow Branch', mobile: masked(AGENT.mobile) };
  const registering = () => !!auth && state.registerTokens.has(auth.replace('Bearer ', ''));
  const startRegister = (): Reply => {
    state.registerTokens.add('reg-1');
    return [200, { registerToken: 'reg-1', staff }];
  };
  if (route === 'POST /mobile/auth/register/start') {
    if (body.staffId !== AGENT.staffId || body.branchId !== AGENT.branchId) return err(404, 'STAFF_NOT_FOUND', 'We could not find this Staff ID in this branch.');
    if (state.phone === 'approved') return err(409, 'ALREADY_REGISTERED', 'This phone is already registered. Please log in.');
    if (state.phone === 'pending') return err(409, 'DEVICE_PENDING', 'This phone is waiting for your Branch Manager.', { requestedAt: NOW, branchManager: MANAGER });
    return startRegister();
  }
  if (route === 'POST /mobile/auth/forgot-password/start') {
    if (body.staffId !== AGENT.staffId) return err(404, 'STAFF_NOT_FOUND', 'We could not find this Staff ID.');
    if (state.phone !== 'approved') return err(403, 'NOT_THIS_PHONE', 'A password can be changed only on your approved phone.');
    return startRegister();
  }
  if (/^POST \/mobile\/auth\/(register\/otp|register|forgot-password\/otp|forgot-password)$/.test(route)) {
    if (!registering()) return err(401, 'TOKEN_INVALID', 'invalid or expired token');
    if (!body.password || body.password.length < 8) return err(400, 'WEAK_PASSWORD', 'Use at least 8 characters', { fields: { password: 'Use at least 8 characters' } });
    if (route.endsWith('/otp')) return [200, { sentTo: staff.mobile, expiresInSeconds: 300, resendAfterSec: 30 }];
    if (body.otp !== REGISTER_OTP) return err(400, 'OTP_INCORRECT', 'That OTP is not correct', { triesLeft: 2 });
    if (route.endsWith('forgot-password')) return [200, { changed: true }];
    state.phone = 'pending';
    return [201, { status: 'PENDING', requestedAt: NOW, branchManager: MANAGER }];
  }
  if (route === 'POST /mobile/auth/register/status') {
    const status = { pending: 'PENDING', approved: 'APPROVED', rejected: 'REJECTED' }[state.phone as string] ?? 'NONE';
    return [200, { status, requestedAt: NOW, rejectReason: status === 'REJECTED' ? 'Not the office phone' : null, branchManager: MANAGER }];
  }
  if (route === 'POST /mobile/auth/device-change') {
    if (auth !== 'Bearer dev-1') return err(401, 'TOKEN_INVALID', 'invalid or expired token');
    state.phone = 'none';
    return [200, { registerAgain: true }];
  }
  if (route === 'POST /mobile/auth/change-password') {
    // With the login token (More > Change password) the same login goes on.
    if (authed()) {
      if (body.oldPassword !== AGENT.password) return err(400, 'WRONG_PASSWORD', 'The current password is not correct');
      return [200, { changed: true }];
    }
    if (!auth || !state.changeTokens.has(auth.replace('Bearer ', ''))) return err(401, 'TOKEN_INVALID', 'invalid or expired token');
    if (!body.newPassword || body.newPassword.length < 8) return err(400, 'VALIDATION', 'Use at least 8 characters', { fields: { newPassword: 'Use at least 8 characters' } });
    return [200, { token: issueToken(), user: USER }];
  }
  if (!authed()) return err(401, auth ? 'TOKEN_INVALID' : 'TOKEN_MISSING', auth ? 'invalid or expired token' : 'missing auth token');
  if (route === 'GET /mobile/me') return [200, { user: USER }];
  if (route === 'PUT /mobile/auth/push-token') return [200, { updated: true }];
  if (route === 'POST /mobile/auth/logout') {
    state.tokens.delete(auth!.replace('Bearer ', ''));
    return [200, { ok: true }];
  }

  // -------- master data (3, 4, 6) --------
  if (route === 'GET /mobile/menu') return state.menu ? [200, state.menu] : err(404, 'NOT_FOUND', `No route ${route}`);
  if (route === 'GET /mobile/lookups') return [200, { ...LOOKUPS, fields: { ...state.fields }, schemes: state.lookupSchemes }];
  let m = /^GET \/mobile\/pincodes\/(\d+)$/.exec(route);
  if (m) {
    const p = PINS[m[1]];
    if (!p) return err(404, 'PINCODE_UNKNOWN', 'We do not know this PIN code');
    return [200, {
      pincode: m[1], area: p.area, district: p.district, state: p.served ? 'Uttar Pradesh' : 'Delhi', branch: 'Lucknow Branch', servedByBranch: p.served,
      message: p.served ? 'Lucknow Branch serves this PIN' : 'Lucknow Branch does not serve this PIN code',
    }];
  }
  if (route === 'GET /mobile/consent-texts') return [200, { items: consentTexts(query.get('language')) }];

  // -------- customer list --------
  if (route === 'GET /mobile/customers' && query.get('stage')) {
    // A Home stage tile: the step of the card; centers are chips.
    const step = Number(query.get('stage'));
    const centerId = query.get('centerId');
    const inStage = [...state.customers.values()].sort((a, b) => b.id - a.id).map(listItem).filter(i => i.step === step);
    const centers = [...new Map(inStage.filter(i => i.center).map(i => [i.center!.id, i.center!])).values()].map(c => ({ ...c, count: inStage.filter(i => i.center?.id === c.id).length }));
    const items = inStage.filter(i => !centerId || i.center?.id === Number(centerId));
    return [200, { items, total: items.length, nextCursor: null, stage: { step, label: ['Onboard', 'Income'][step - 1] ?? `Stage ${step}`, count: inStage.length }, centers }];
  }
  if (route === 'GET /mobile/customers') {
    const segment = query.get('segment') ?? 'onboarding';
    const status = query.get('status') ?? 'all';
    const q = (query.get('q') ?? '').toLowerCase();
    const limit = Number(query.get('limit') ?? 20);
    const before = query.get('before');
    const all = [...state.customers.values()].sort((a, b) => b.id - a.id);
    const inSegment = all.filter(r => (segment === 'applications' ? !!r.application : true));
    const counts = { all: inSegment.length, draft: inSegment.filter(r => r.application?.status === 'Draft').length, submitted: inSegment.filter(r => r.application?.status === 'Submitted').length, sentBack: inSegment.filter(r => r.decision?.outcome === 'SENT_BACK').length, sanctioned: inSegment.filter(r => r.application?.status === 'Sanctioned').length };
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

  // -------- 76: start the repeat loan of a repaid loan --------
  m = /^POST \/mobile\/loans\/(\d+)\/repeat$/.exec(route);
  if (m) {
    const r = [...state.customers.values()].find(x => x.repaidLoanId === Number(m![1]));
    if (!r) return err(404, 'LOAN_ACCOUNT_NOT_FOUND', 'Loan not found');
    if (!r.repeat) {
      r.repeat = true;
      r.application = { id: 613, applicationNo: 'APP-26-00613', status: 'Draft' };
      r.income = undefined;
      r.loan = undefined;
    }
    return [200, fileOf(r)];
  }

  // -------- 89, 90: the Aadhaar of a new customer, before there is a customer --------
  if (route === 'POST /mobile/aadhaar/otp') {
    if (!body.consents?.length) return err(400, 'CONSENT_REQUIRED', 'Take the Aadhaar consent first');
    if (body.aadhaarNumber === '234567890123') return err(400, 'VALIDATION', 'This is not a valid Aadhaar number. Check the 12 digits', { fields: { aadhaarNumber: 'This is not a valid Aadhaar number. Check the 12 digits' } });
    if (body.aadhaarNumber.endsWith('0000')) return err(400, 'AADHAAR_NOT_FOUND', 'No Aadhaar found for this number. Check the 12 digits.');
    state.newAadhaar = { id: 41, number: body.aadhaarNumber, tries: 3, verified: false };
    return [200, { verificationId: 41, aadhaarLast4: body.aadhaarNumber.slice(-4), resendAfterSec: 30 }];
  }
  if (route === 'POST /mobile/aadhaar/verify') {
    const v = state.newAadhaar;
    if (!v || v.id !== body.verificationId) return err(404, 'VERIFICATION_NOT_FOUND', 'This OTP is too old.');
    if (body.otp !== OTP) {
      v.tries -= 1;
      return v.tries <= 0 ? err(429, 'OTP_LOCKED', '3 wrong OTPs. Send a new OTP.') : err(400, 'OTP_INVALID', 'the OTP is not correct', { triesLeft: v.tries });
    }
    v.verified = true;
    return [200, aadhaarCard(v.number)];
  }

  // -------- 5: new customer --------
  if (route === 'POST /mobile/customers' && body.verificationId !== undefined) {
    const v = state.newAadhaar;
    if (!v?.verified || v.id !== body.verificationId) return err(409, 'STEP_OUT_OF_ORDER', 'verify the Aadhaar OTP first');
    if (!/^[6-9]\d{9}$/.test(body.mobile ?? '')) return err(400, 'VALIDATION', 'A mobile number starts with 6, 7, 8 or 9', { fields: { mobile: 'A mobile number starts with 6, 7, 8 or 9' } });
    const card = aadhaarCard(v.number);
    const mine = [...state.customers.values()].find(c => c.byAadhaar && c.name === card.person.name);
    if (mine) return [200, { ...fileOf(mine), resumed: true }];
    if ([...state.customers.values()].some(c => c.mobile === body.mobile)) return err(409, 'MOBILE_IN_USE', 'This mobile is on another customer. Enter her own number.', { fields: { mobile: 'This mobile is on another customer. Enter her own number.' } });
    const r = seedCustomer('captured', { name: card.person.name, mobile: body.mobile, gender: 'Female', dob: card.person.dob, pin: body.pin ?? card.person.address.pin, village: body.village ?? card.person.address.village });
    Object.assign(r, { aadhaarAt: NOW, byAadhaar: true, careOf: card.person.careOf, permanent: body.pin ? 'House 42, Ward 3, Sitapur 261001' : undefined });
    return [201, { ...fileOf(r), resumed: false }];
  }
  if (route === 'POST /mobile/customers') {
    const fields: Record<string, string> = {};
    if (!/^[6-9]\d{9}$/.test(body.mobile ?? '')) fields.mobile = 'A mobile number starts with 6, 7, 8 or 9';
    if (!body.dob) fields.dob = 'Select the date of birth';
    if (!body.name?.trim()) fields.name = 'Enter the full name';
    if (Object.keys(fields).length) return err(400, 'VALIDATION', Object.values(fields)[0], { fields });
    if (body.mobile === '9999999999') return err(409, 'DUPLICATE_LEAD', 'This customer is with another agent');
    // The server's real sentence: the agent's own customer 1, entered with another mobile or PAN. It names no field.
    if (body.pan === 'AAAAA0000A') {
      const mine = [...state.customers.values()][0];
      return err(409, 'IDENTITY_MISMATCH', `you already have lead #${mine?.id ?? 1} for this customer with a different mobile or PAN — open it and correct it there`);
    }
    const existing = [...state.customers.values()].find(r => r.mobile === body.mobile);
    if (existing) return [200, { ...fileOf(existing), resumed: true }];
    const r = seedCustomer('captured', { name: body.name, mobile: body.mobile, gender: body.gender, dob: body.dob, pin: body.pin, village: body.village });
    r.pan = body.pan ?? '';
    return [201, { ...fileOf(r), resumed: false }];
  }

  // -------- 21 to 25: villages and centers --------
  if (route === 'GET /mobile/villages') return [200, { items: VILLAGES }];
  if (route === 'GET /mobile/centers') return [200, { items: [...state.centers.values()].map(centerOut) }];
  const centerFields = (b: any) => {
    const fields: Record<string, string> = {};
    if (!b.name?.trim()) fields.name = 'Enter the center name';
    if (!VILLAGES.some(v => v.id === b.villageId)) fields.villageId = 'Choose the village';
    if (!b.meetingPlace?.trim()) fields.meetingPlace = 'Enter the meeting place';
    if (!(b.meetingDay >= 1 && b.meetingDay <= 6)) fields.meetingDay = 'Choose Monday to Saturday';
    if (b.latitude == null || b.longitude == null) fields.latitude = 'Capture the GPS location';
    if (b.gpsAccuracyM != null && b.gpsAccuracyM > 100) fields.gpsAccuracyM = 'GPS is not accurate enough (±100 m)';
    return fields;
  };
  if (route === 'POST /mobile/centers') {
    if (body.isMockLocation) return err(400, 'MOCK_LOCATION', 'This phone reports a mock location');
    const fields = centerFields(body);
    if (Object.keys(fields).length) return err(400, 'VALIDATION', Object.values(fields)[0], { fields });
    if ([...state.centers.values()].some(c => c.name === body.name)) return err(409, 'CENTER_NAME_TAKEN', 'A center with this name already exists');
    const taken = [...state.centers.values()].find(c => c.status !== 'Inactive' && c.meetingDay === body.meetingDay && c.meetingTime === body.meetingTime);
    if (taken) {
      const text = `${taken.name} already meets on that day at ${taken.meetingTime}. Choose another time or day`;
      return err(409, 'MEETING_TIME_TAKEN', text, { fields: { meetingTime: text } });
    }
    const { villageId, ...rest } = body;
    return [201, centerOut(seedCenter({ ...rest, villageId }))];
  }
  m = /^(GET|PUT) \/mobile\/centers\/(\d+)$/.exec(route);
  if (m) {
    const c = state.centers.get(Number(m[2]));
    if (!c) return err(404, 'CENTER_NOT_FOUND', 'Center not found');
    if (m[1] === 'PUT') {
      const fields = centerFields(body);
      if (Object.keys(fields).length) return err(400, 'VALIDATION', Object.values(fields)[0], { fields });
      Object.assign(c, body);
    }
    return [200, centerOut(c)];
  }

  // -------- 27 to 35: groups --------
  m = /^(GET|POST) \/mobile\/centers\/(\d+)\/groups$/.exec(route);
  if (m) {
    const centerId = Number(m[2]);
    if (!state.centers.has(centerId)) return err(404, 'CENTER_NOT_FOUND', 'Center not found');
    if (m[1] === 'GET') return [200, { items: [...state.groups.values()].filter(g => g.centerId === centerId).map(groupOut).map(({ id, code, name, status, statusText, size }) => ({ id, code, name, status, statusText, memberCount: size.members })) }];
    if (!body.name?.trim()) return err(400, 'VALIDATION', 'Enter the group name', { fields: { name: 'Enter the group name' } });
    if ([...state.groups.values()].some(g => g.centerId === centerId && g.name === body.name)) return err(409, 'GROUP_NAME_TAKEN', 'A group with this name exists in the center');
    return [201, groupOut(seedGroup(centerId, [], { name: body.name }))];
  }
  m = /^(GET|PATCH|POST) \/mobile\/groups\/(\d+)(?:\/(.+))?$/.exec(route);
  if (m) {
    const g = state.groups.get(Number(m[2]));
    if (!g) return err(404, 'GROUP_NOT_FOUND', 'Group not found');
    const action = `${m[1]} ${m[3] ?? ''}`.trim();
    if (action === 'GET candidates') {
      const items = [...state.customers.values()].filter(c => !g.memberIds.includes(c.id)).map(c => {
        const other = c.groupId && c.groupId !== g.id;
        const wrong = c.loan && c.loan.form.frequency !== state.centers.get(g.centerId)?.meetingFrequency;
        const code = !c.loan ? 'MEMBER_NOT_READY' : other ? 'MEMBER_IN_OTHER_GROUP' : wrong ? 'FREQUENCY_MISMATCH' : null;
        const reason = { MEMBER_NOT_READY: 'Fill the loan application first', MEMBER_IN_OTHER_GROUP: 'Already in another group', FREQUENCY_MISMATCH: 'Loan frequency differs from the center' };
        return {
          customerId: c.id, customerNo: `CUS-${String(c.id).padStart(6, '0')}`, name: c.name, applicationNo: c.application?.applicationNo ?? null, amount: c.loan?.form.amount ?? null,
          frequency: c.loan?.form.frequency ?? null, frequencyText: c.loan ? 'Weekly' : null, verified: !!c.aadhaarAt, distanceM: 120,
          canJoin: !code, code, reason: code ? reason[code as keyof typeof reason] : null,
          clashes: state.clashes.filter(x => x.includes(c.id)).map(x => ({ customerId: x.find(i => i !== c.id)!, code: 'SAME_HOUSEHOLD', reason: 'Same household · one member per household' })),
        };
      });
      return [200, { size: groupOut(g).size, more: false, items: items.sort((a, b) => Number(b.canJoin) - Number(a.canJoin)) }];
    }
    if (action === 'GET') return [200, groupOut(g)];
    if (action === 'PATCH') {
      if (!['Forming', 'CGT'].includes(g.status)) return err(409, 'GROUP_LOCKED', 'The group can no longer change');
      Object.assign(g, body);
      return [200, groupOut(g)];
    }
    if (action === 'POST members') {
      if (g.status !== 'Forming') return err(409, 'GROUP_LOCKED', 'Members change only while Forming');
      const ids: number[] = body.customerIds ?? [];
      if (g.memberIds.length + ids.length > 10) return err(400, 'GROUP_SIZE', 'A group has 4 to 10 members');
      const problems = ids.flatMap(id => {
        const c = state.customers.get(id);
        if (!c?.loan) return [{ customerId: id, code: 'MEMBER_NOT_READY', message: 'Fill the loan application first' }];
        if (c.groupId && c.groupId !== g.id) return [{ customerId: id, code: 'MEMBER_IN_OTHER_GROUP', message: 'Already in another group' }];
        if (c.loan.form.frequency !== state.centers.get(g.centerId)?.meetingFrequency) return [{ customerId: id, code: 'FREQUENCY_MISMATCH', message: 'Loan frequency differs from the center' }];
        return [];
      });
      if (problems.length) return err(400, problems[0].code, problems[0].message, { members: problems });
      ids.forEach(id => {
        const c = state.customers.get(id)!;
        c.groupId = g.id;
        c.centerId = g.centerId;
        if (!g.memberIds.includes(id)) g.memberIds.push(id);
      });
      return [200, groupOut(g)];
    }
    const rm = /^POST members\/(\d+)\/remove$/.exec(action);
    if (rm) {
      const id = Number(rm[1]);
      if (!g.memberIds.includes(id)) return err(404, 'MEMBER_NOT_FOUND', 'Not a member of this group');
      if ((body.reason ?? '').trim().length < 5) return err(400, 'VALIDATION', 'Write the reason (5-200 letters)', { fields: { reason: 'Write the reason (5-200 letters)' } });
      g.memberIds = g.memberIds.filter((x: number) => x !== id);
      delete g.pledges[id];
      const c = state.customers.get(id);
      if (c) c.groupId = undefined;
      return [200, groupOut(g)];
    }
    if (action === 'POST pledge') {
      if (!body.image) return err(400, 'VALIDATION', 'The pad is empty', { fields: { image: 'The pad is empty' } });
      if (body.mode === 'THUMB' && !body.witness) return err(400, 'VALIDATION', 'Choose the witness', { fields: { witness: 'Choose the witness' } });
      if (!g.memberIds.includes(body.customerId)) return err(404, 'MEMBER_NOT_FOUND', 'Not a member of this group');
      g.pledges[body.customerId] = { mode: body.mode, at: NOW };
      return [200, groupOut(g)];
    }
    if (action === 'POST cgt') {
      if (g.cgtDone >= 3) return err(409, 'CGT_COMPLETE', 'All three CGT sessions are done');
      if (!g.noRelativesAttested || g.memberIds.length < 4) return err(400, 'GROUP_NOT_READY', 'Finish the formation checks first', { checks: groupOut(g).checks.filter((c: any) => c.status !== 'passed') });
      const minutes = (Date.parse(body.endedAt) - Date.parse(body.startedAt)) / 60000;
      if (!(minutes >= 45)) return err(400, 'CGT_TOO_SHORT', 'A CGT session lasts at least 45 minutes');
      g.cgtDone += 1;
      g.status = 'CGT';
      const present = (body.attendance ?? []).filter((a: any) => a.present).length;
      g.sessions.push({
        id: g.sessions.length + 1, sessionNo: g.cgtDone, status: 'Done', startedAt: body.startedAt, endedAt: body.endedAt, topics: body.topics ?? [],
        present, total: g.memberIds.length, notes: body.notes ?? null, conductedBy: USER.name, testLocation: false,
      });
      return [200, { ...groupOut(g), session: { sessionNo: g.cgtDone, status: 'Done', restarted: false, message: `CGT ${g.cgtDone} recorded` } }];
    }
    if (action === 'POST grt-request') {
      if (g.cgtDone < 3 || Object.keys(g.pledges).length < g.memberIds.length) return err(400, 'GROUP_NOT_READY', 'Finish CGT 3 and every pledge first');
      if (!body.proposedDate || !body.proposedTime) return err(400, 'VALIDATION', 'Choose the date and time', { fields: { proposedDate: 'Choose the date' } });
      g.status = 'GRT requested';
      g.grtFor = `${body.proposedDate} ${body.proposedTime}`;
      return [200, groupOut(g)];
    }
    return err(404, 'NOT_FOUND', `No route ${route}`);
  }

  m = /^(GET|PATCH) \/mobile\/customers\/(\d+)$/.exec(route);
  if (m) {
    const r = state.customers.get(Number(m[2]));
    if (!r) return err(404, 'NOT_FOUND', 'Customer not found');
    if (m[1] === 'GET') return [200, fileOf(r)];
    if (r.application && !r.declined) return err(409, 'APPLICATION_STARTED', 'the loan application is already open — change the details there');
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
      if (consentTexts(body.language).some(t => !body.consents.some((x: any) => x.version === t.version))) return err(409, 'CONSENT_VERSION_STALE', 'The consent wording changed');
      if (r.otpTries <= 0) return err(429, 'OTP_LOCKED', '3 wrong OTPs. Send a new OTP.');
      if (body.otp !== OTP) {
        r.otpTries -= 1;
        if (r.otpTries <= 0) return err(429, 'OTP_LOCKED', '3 wrong OTPs. Send a new OTP.');
        return err(400, 'OTP_INCORRECT', `incorrect OTP — ${r.otpTries} attempt(s) left`, { triesLeft: r.otpTries });
      }
      r.consentAt = NOW;
      r.consentLanguage = body.language ?? 'en';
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
      if (addressLock(r)) return err(409, 'ADDRESS_LOCKED', addressLock(r)!);
      r.address = { ...body, district: PINS[body.pin]?.district ?? 'Lucknow', fromAadhaar: true, saved: true };
      return [200, fileOf(r)];
    case 'PUT kyc-ids':
      if (!r.address) return outOfOrder('ADDRESS');
      if (body.voterId === 'ABC1111111') return err(409, 'DUPLICATE_VOTER_ID', 'This Voter ID belongs to another customer');
      // Only what changed is sent: a key left out keeps the saved number.
      r.otherKyc = { voterId: body.voterId ?? r.otherKyc?.voterId ?? null, pan: ('pan' in body ? body.pan : r.otherKyc?.pan) || null, panVerified: false };
      r.otherKyc.panVerified = !!r.otherKyc.pan && r.otherKyc.pan !== 'ABCDE9999Z';
      return [200, { ...fileOf(r), panMessage: body.pan === 'ABCDE9999Z' ? 'PAN name does not match the customer' : null }];
    case 'POST credit-check':
      if (screenOf(r)?.screen !== 'CREDIT_CHECK') return outOfOrder(screenOf(r)?.screen ?? 'CUSTOMER_ONBOARDING');
      if (r.otherKyc!.voterId === 'ABC1237777') return err(502, 'VENDOR_UNAVAILABLE', 'The credit bureau is down. Try again in a few minutes.');
      runBureau(r);
      return [200, { ...fileOf(r), reusedReport: false }];
    // -------- 17, 18: income --------
    case 'GET income':
      if (!r.creditCheck?.eligible) return outOfOrder('CREDIT_CHECK');
      return [200, {
        customerId: r.id, application: r.application,
        bureau: { score: r.creditCheck.score, activeLenders: r.creditCheck.lenders, outstanding: r.creditCheck.outstanding, monthlyObligation: BUREAU_EMI, maxDpd24m: 0, checkedAt: NOW, bureau: 'CRIF High Mark' },
        fields: state.fields, income: r.income ?? null,
      }];
    case 'PUT income': {
      if (!r.creditCheck?.eligible) return outOfOrder('CREDIT_CHECK');
      if (r.confirmedAt) return err(409, 'APPLICATION_SUBMITTED', 'The application has gone ahead; the income can no longer change');
      const fields: Record<string, string> = {};
      if (!body.activities?.length || body.activities.length > 3) fields.activities = 'Add 1 to 3 business activities';
      body.activities?.forEach((a: any, i: number) => {
        if (!a.lines?.some((l: any) => !EXPENSE_CODES.has(l.item) && l.amount > 0)) fields[`activities.${i}.lines`] = 'Enter at least one income line';
        if (a.category === 'Salary' && !a.employerName) fields[`activities.${i}.employerName`] = 'Enter the employer';
      });
      if (body.members?.length > 5) fields.members = 'At most 5 other earners';
      body.members?.forEach((m: any, i: number) => {
        if (['SON', 'DAUGHTER'].includes(m.relation) && typeof m.unmarried !== 'boolean') fields[`members.${i}.unmarried`] = 'Say whether married or unmarried';
      });
      const spouse = [...(body.members ?? []), body.coApplicant].some((e: any) => e?.relation === 'SPOUSE');
      if (spouse && body.otherIncome?.SPOUSE_EARNINGS) fields['otherIncome.SPOUSE_EARNINGS'] = 'The husband or wife is already an earner';
      if (!(body.householdExpenses?.FOOD > 0)) fields['householdExpenses.FOOD'] = 'Enter the food cost';
      if (Object.keys(fields).length) return err(400, 'VALIDATION', Object.values(fields)[0], { fields });
      saveIncome(r, body);
      return [200, { ...fileOf(r), version: r.income.version }];
    }
    // -------- 19, 20: loan application --------
    case 'GET application': {
      if (!r.income?.result.eligible) return outOfOrder('INCOME_ASSESSMENT');
      const res = r.income.result;
      return [200, {
        customerId: r.id, application: r.application, incomeEligible: true, eligibleLoanAmount: res.eligibleLoanAmount,
        maxAffordableInstalment: res.maxAffordableInstalment, loanCycle: 1,
        schemes: state.schemes.map(sc => ({ ...sc, eligibleAmount: sc.startsOn ? 0 : sc.eligibleAmount ?? res.eligibleLoanAmount, documents: docsOut(r, SCHEME_DOCS),
          insuranceCovers: sc.insuranceCovers ?? [{ cover: 'SINGLE', percent: sc.insurancePercent, amount: sc.insuranceAmount }],
          peopleDocuments: { coApplicant: sc.fields['coApplicant.aadhaar'] === 'hidden' ? [] : docsOut(r, CO_AADHAAR_DOCS), nominee: sc.fields['nominee.aadhaar'] === 'hidden' ? [] : docsOut(r, NOMINEE_AADHAAR_DOCS) },
        })),
        incomeCoApplicant: r.income.coApplicant ? { name: r.income.coApplicant.name, relation: r.income.coApplicant.relation, occupation: r.income.coApplicant.occupation } : null,
        relations: ['HUSBAND', 'SPOUSE', 'FATHER', 'MOTHER', 'SON', 'DAUGHTER', 'OTHER'],
        form: r.loan ? savedForm(r) : null, previous: r.loan ? null : r.previous ?? null, problems: r.problems ?? [], quote: r.loan?.quote ?? null,
      }];
    }
    case 'PUT application': {
      if (!r.income?.result.eligible) return outOfOrder('INCOME_ASSESSMENT');
      if (r.confirmedAt) return err(409, 'APPLICATION_SUBMITTED', 'The application is already submitted');
      const sc = state.schemes.find(x => x.id === body.productId);
      const needs = (key: string) => (sc?.fields[key] ?? 'required') === 'required';
      const fields: Record<string, string> = {};
      if (!sc) fields.productId = 'Choose a scheme';
      else if (body.amount < sc.minAmount || body.amount > r.income.result.eligibleLoanAmount) fields.amount = `Between ₹${sc.minAmount} and ₹${r.income.result.eligibleLoanAmount}`;
      if (sc && !sc.tenures.includes(body.tenureMonths)) fields.tenureMonths = 'Choose a tenure of the scheme';
      if ((needs('coApplicant') || body.coApplicant) && !body.coApplicant?.name?.trim()) fields['coApplicant.name'] = 'Enter the co-applicant name';
      const insured = body.insurance || (body.insuranceCover && body.insuranceCover !== 'NONE');
      if ((needs('nominee') || insured) && !body.nominee) fields['nominee.name'] = 'Insurance needs a nominee';
      if (body.insuranceCover === 'DOUBLE' && !body.coApplicant) fields.insuranceCover = 'Double insurance needs a co-applicant';
      if (sc && needs('coApplicant.aadhaar') && body.coApplicant && !/^\d{4}$/.test(body.coApplicant.aadhaarLast4 ?? '')) fields['coApplicant.aadhaarLast4'] = 'Enter the last 4 digits';
      if (sc && needs('utilisation.assetOrActivity') && !body.utilisation?.assetOrActivity) fields['utilisation.assetOrActivity'] = 'Enter the asset or activity';
      if (Object.keys(fields).length) return err(400, 'VALIDATION', Object.values(fields)[0], { fields });
      const center = r.centerId ? state.centers.get(r.centerId) : null;
      if (center && center.meetingFrequency !== body.frequency) {
        return err(400, 'VALIDATION', `Use the center's frequency (${center.meetingFrequency})`, { fields: { frequency: `Use the center's frequency (${center.meetingFrequency})` } });
      }
      saveLoan(r, body);
      const u = body.utilisation;
      const flags = u && body.amount > (u.quotationAmount ?? 0) - (u.ownContribution ?? 0) ? [{ code: 'UTILISATION_GAP', message: 'The loan is more than the quotation less the own contribution' }] : [];
      const named = r.income.coApplicant?.name;
      if (named && body.coApplicant && body.coApplicant.name !== named) flags.push({ code: 'CO_APPLICANT_DIFFERS', message: `The household income names ${named} as the co-applicant` });
      return [200, { ...fileOf(r), quote: r.loan!.quote, flags }];
    }
    // -------- 26: customer's center --------
    case 'PUT center': {
      if (!r.loan) return outOfOrder('LOAN_APPLICATION');
      const c = state.centers.get(body.centerId);
      if (!c) return err(404, 'CENTER_NOT_FOUND', 'Center not found');
      if (c.status === 'Inactive') return err(409, 'CENTER_INACTIVE', 'This center is inactive');
      if (c.meetingFrequency !== r.loan.form.frequency) {
        return err(409, 'FREQUENCY_MISMATCH', `The center meets ${c.meetingFrequency.toLowerCase()}; the loan is ${r.loan.form.frequency.toLowerCase()}. Change the loan's frequency or choose another center.`);
      }
      r.centerId = c.id;
      return [200, fileOf(r)];
    }
    // -------- 36 to 39: confirmation --------
    case 'GET confirmation':
      return [200, confirmationOf(r, query.get('language') ?? 'en')];
    case 'POST confirmation/otp': {
      const view = confirmationOf(r, body?.language ?? 'en');
      if (!view.ready) return err(400, 'SUBMIT_BLOCKED', view.errors[0]?.message ?? 'Not ready', { errors: view.errors });
      r.otpTries = 3;
      return [200, { sentTo: masked(r.mobile), expiresInSeconds: 300, resendAfterSec: 30 }];
    }
    case 'POST confirmation': {
      const view = confirmationOf(r, body.language ?? 'en');
      if (r.confirmedAt && !view.revised) return err(409, 'APPLICATION_SUBMITTED', 'The application is already submitted');
      if (!view.ready) return err(400, 'SUBMIT_BLOCKED', view.errors[0]?.message ?? 'Not ready', { errors: view.errors });
      const given = (body.consents ?? []).map((c: any) => `${c.type}@${c.version}`);
      if (LOAN_CONSENTS.some(c => !given.includes(`${c.type}@${c.version}`))) return err(409, 'CONSENT_VERSION_STALE', 'The consent wording changed. Read it again.');
      const thumb = [body.signatures?.borrower, body.signatures?.coApplicant].some((x: any) => x?.mode === 'THUMB');
      if ((body.language === 'hi' || thumb) && !body.readAloud) return err(400, 'READ_ALOUD_REQUIRED', 'read the KFS out to the customer first', { fields: { readAloud: 'Read the KFS out to the customer' } });
      if (body.otp !== OTP) {
        r.otpTries -= 1;
        return err(400, 'OTP_INVALID', 'The OTP is not correct', { triesLeft: Math.max(0, r.otpTries) });
      }
      if (!body.signatures?.borrower?.image) return err(400, 'VALIDATION', 'The borrower must sign', { fields: { 'signatures.borrower': 'The borrower must sign' } });
      r.confirmedSha = view.kfs?.sha256;
      if (view.revised) r.decision = { ...r.decision, revisedKfsRequired: false };
      else {
        r.confirmedAt = NOW;
        r.decision = undefined;
        r.application = { ...r.application!, status: 'Submitted' };
      }
      return [200, { ...fileOf(r), kfsId: 77, sha256: view.kfs?.sha256, revised: !!view.revised }];
    }
    case 'POST confirmation/decline':
      if (body.reason === 'OTHER' && (body.note ?? '').trim().length < 5) return err(400, 'VALIDATION', 'Write the reason (5-300 letters)', { fields: { note: 'Write the reason (5-300 letters)' } });
      r.declined = body.reason;
      r.application = { ...r.application!, status: 'Cancelled' };
      if (r.groupId) {
        const g = state.groups.get(r.groupId);
        if (g) g.memberIds = g.memberIds.filter((x: number) => x !== r.id);
        r.groupId = undefined;
      }
      return [200, fileOf(r)];
  }
  m = /^(POST|DELETE|GET) documents\/(\w+)(\/file)?$/.exec(sub);
  if (m) {
    if (m[1] === 'GET') return r.docs[m[2]] ? [200, 'PNG'] : err(404, 'NOT_FOUND', 'No file');
    const type = m[2];
    if (![...onboardingDocs(), ...SCHEME_DOCS, ...CO_AADHAAR_DOCS, ...NOMINEE_AADHAAR_DOCS].some(d => d.type === type)) return err(400, 'VALIDATION', 'Unknown document type');
    if (r.application && r.application.status !== 'Draft') return err(409, 'APPLICATION_SUBMITTED', 'The application is with the credit team');
    if (m[1] === 'DELETE') {
      if (r.docs[m[2]]?.status) return err(409, 'DOCUMENT_REVIEWED', 'A reviewed document stays on record. Upload a new one.');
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
  const formValues = isForm ? Object.fromEntries((init.body as any).entries()) : undefined;
  const auth = (init.headers as Record<string, string> | undefined)?.Authorization;
  calls.push({ method, path, body, auth, query: u.search, ...(formValues ? { form: formValues } : {}) });
  const forced = state.failNext.get(`${method} ${path}`);
  if (forced) state.failNext.delete(`${method} ${path}`);
  if (forced === 'network') throw new TypeError('Network request failed');
  const known = !!auth && state.tokens.has(auth.replace('Bearer ', ''));
  const money = forced || !known ? null : handleMoney(method, path, u.searchParams, formValues ?? body);
  if (money === 'lost') throw new TypeError('Network request failed');
  // 25 Dec 2026: the repeat-safe saves. A key seen before answers `repeated` and saves nothing; a form changed by someone else is refused.
  const headers = (init.headers ?? {}) as Record<string, string>;
  const key = headers['Idempotency-Key'];
  const form = /^\/mobile\/customers\/(\d+)\/(personal|address|kyc-ids|income)$/.exec(path);
  const section = form ? (form[2] === 'kyc-ids' ? 'ids' : form[2]) : null;
  const rec = form ? state.customers.get(Number(form[1])) : undefined;
  calls[calls.length - 1].key = key;
  calls[calls.length - 1].baseVersion = headers['X-Base-Version'];
  const again = !forced && known && key && state.saved.has(key);
  const conflict = !forced && known && !again && method === 'PUT' && rec && section && headers['X-Base-Version'] && headers['X-Base-Version'] !== versionsOf(rec)[section];
  const [status, payload] = forced
    ?? (again ? ([200, { repeated: true, id: state.saved.get(key)! }] as Reply) : null)
    ?? (conflict ? err(409, 'VERSION_CONFLICT', 'this was changed on the server after it was loaded on the phone', { section, version: versionsOf(rec!)[section!] }) : null)
    ?? money ?? handle(method, path, u.searchParams, body, auth);
  if (status >= 200 && status < 300 && !again) {
    if (rec && section && method === 'PUT') changedElsewhere(rec, section as (typeof SECTIONS)[number]);
    const id = (payload as any)?.customer?.id ?? (payload as any)?.id;
    if (key && typeof id === 'number') state.saved.set(key, id);
  }
  if (state.loseNext.delete(`${method} ${path}`)) throw new TypeError('Network request failed');
  return {
    ok: status >= 200 && status < 300,
    status,
    headers: { get: () => (typeof payload === 'string' && payload.startsWith('<') ? 'text/html; charset=utf-8' : 'application/json') },
    blob: async () => payload,
    text: async () => (payload === undefined ? '' : typeof payload === 'string' ? payload : JSON.stringify(payload)),
  };
};

reset();

export const install = () => {
  (globalThis as any).fetch = jest.fn(fakeFetch);
};
