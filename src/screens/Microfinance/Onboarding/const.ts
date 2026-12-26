import { PEOPLE } from '../mock';
import { TOTAL_STAGES } from '../const';

/** Demo customer of the later-stage mock screens (repeat loan). Stage 1 uses the server's customer file. */
export const CUSTOMER = {
  id: PEOPLE.sunita.id,
  appId: PEOPLE.sunita.appId ?? '',
  name: PEOPLE.sunita.name,
  mobile: PEOPLE.sunita.mobile,
  gender: 'Female',
  /** DD/MM/YYYY, the format AppDatePicker stores. */
  dob: '12/04/1988',
  dobLabel: '12 Apr 1988',
  age: 38,
  pin: '226301',
  village: 'Rampur',
  center: 'Rampur Center 04',
  aadhaarLast4: '4821',
  capturedOn: '26 Oct 2026',
};

export const ONBOARDING_STEPS = ['Captured', 'Mobile OTP', 'Aadhaar & photo', 'Profile', 'Credit check', 'Apply'];

/** Header subtitle of every stage-1 screen: "Step 1 of 10 · Sunita Devi". */
export const stepSubtitle = (context: string) => `Step 1 of ${TOTAL_STAGES} · ${context}`;

export const MOBILE_RE = /^[6-9]\d{9}$/;
export const PIN_RE = /^\d{6}$/;
export const PAN_RE = /^[A-Z]{5}[0-9]{4}[A-Z]$/;
export const NAME_RE = /^[A-Za-z][A-Za-z .'-]{1,59}$/;
/** Used until the lookups (API 3) bring the server's limits. */
export const AGE_POLICY = { min: 18, max: 60 };

/** Used until the lookups (API 3) arrive. */
export const GENDERS = ['Female', 'Male', 'Other'];

/** Sandbox customer OTP (spec 12.1). */
export const DEMO_OTP = '123456';
export const OTP_ATTEMPTS = 3;
export const RESEND_SECONDS = 30;
