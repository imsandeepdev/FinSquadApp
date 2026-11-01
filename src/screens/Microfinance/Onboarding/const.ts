import { PEOPLE } from '../mock';
import { TOTAL_STAGES } from '../const';

/** The customer every stage-1 screen works on (spec 7.4). Raw mobile: show it with maskMobile(). */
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

/** "Today" of the onboarding story, so ages in the mockups stay true whatever the phone clock says. */
export const ONBOARDING_DATE = new Date(2026, 9, 26);

export const ONBOARDING_STEPS = ['Captured', 'Mobile OTP', 'Aadhaar & photo', 'Profile', 'Credit check', 'Apply'];

/** Header subtitle of every stage-1 screen: "Step 1 of 10 · Sunita Devi". */
export const stepSubtitle = (context: string) => `Step 1 of ${TOTAL_STAGES} · ${context}`;

export const MOBILE_RE = /^[6-9]\d{9}$/;
export const PIN_RE = /^\d{6}$/;
export const PAN_RE = /^[A-Z]{5}[0-9]{4}[A-Z]$/;
export const NAME_RE = /^[A-Za-z][A-Za-z .'-]{1,59}$/;
export const AGE_POLICY = { min: 18, max: 60 };

/** PIN codes the Lucknow branch serves, with their district. */
export const SERVICEABLE_PINS: Record<string, string> = { '226001': 'Lucknow', '226010': 'Lucknow', '226301': 'Lucknow' };

export const GENDERS = ['Female', 'Male', 'Other'];

/** Sandbox customer OTP (spec 12.1). */
export const DEMO_OTP = '123456';
export const OTP_ATTEMPTS = 3;
export const RESEND_SECONDS = 30;
