/** Customer onboarding: APIs 5, 7 to 16, the customer file, edit, documents. */
import { UploadFile } from '.';
import { ConsentType } from './masterTypes';

// ---------- Requests ----------

/** 5. pan is optional, the rest required. dob is "DD/MM/YYYY", age 18 to 60. */
export interface CreateCustomerBody {
  name: string;
  mobile: string;
  gender: string;
  dob: string;
  pan: string;
  pin: string;
  village: string;
}

/** PATCH /customers/:id: only the changed fields. Mobile locks after OTP, name and DOB after Aadhaar. */
export type UpdateCustomerBody = Partial<CreateCustomerBody>;

export interface ConsentGiven {
  type: ConsentType;
  version: string;
}

/** 8. Send only when all four consents are ticked, with the versions from API 6. */
export interface OtpVerifyBody {
  otp: string;
  consents: ConsentGiven[];
  language: string;
  readAloud: boolean;
}

/** 9. */
export interface AadhaarOtpBody {
  aadhaarNumber: string;
  consents: ConsentGiven[];
}

/** 10. */
export interface AadhaarVerifyBody {
  verificationId: number;
  otp: string;
}

/** 11. JPG or PNG, up to 5 MB. */
export interface LivePhotoBody {
  file: UploadFile;
  latitude?: number;
  longitude?: number;
}

/** 12. alternate optional; earning cannot exceed household. */
export interface PersonalBody {
  gender: string;
  marital: string;
  relation: string;
  relativeName: string;
  mother: string;
  education: string;
  occupation: string;
  alternate: string;
  household: number;
  earning: number;
}

/** 13. When permanent differs: sameAsCurrent false and the full address in one line. */
export interface AddressBody {
  house: string;
  village: string;
  postOffice: string;
  pin: string;
  state: string;
  years: number;
  residence: string;
  sameAsCurrent: boolean;
  permanent: string | null;
}

/** 14. Voter ID required (3 letters, 7 digits), PAN optional. */
export interface KycIdsBody {
  voterId: string;
  pan: string;
}

/** 15. Upload types. */
export type DocumentType = 'voterFront' | 'voterBack' | 'passbook';
/** Types that can be viewed with GET .../documents/:type/file. */
export type ViewableDocumentType = DocumentType | 'aadhaarPhoto' | 'livePhoto';

// ---------- Responses ----------

export interface OtpSendResponse {
  sentTo: string;
  expiresInSeconds: number;
  resendAfterSec: number;
  source: string;
}

export interface AadhaarOtpResponse {
  /** Needed by API 10. */
  verificationId: number;
  aadhaarLast4: string;
  resendAfterSec: number;
}

export type OnboardingScreen =
  | 'CONSENT'
  | 'AADHAAR_KYC'
  | 'FACE_MATCH'
  | 'PERSONAL_DETAILS'
  | 'ADDRESS'
  | 'OTHER_KYC'
  | 'CREDIT_CHECK'
  | 'APPLICATION_HUB';

export interface NextAction {
  step: string;
  screen: OnboardingScreen;
  text: string;
  hint: string;
}

export type StepStatus = 'done' | 'current' | 'pending' | 'failed' | 'blocked';

export interface OnboardingStep {
  key: string;
  label: string;
  title: string;
  status: StepStatus;
  at: string | null;
}

export type EligibilityStatus = 'Pending' | 'Eligible' | 'Not Eligible';

export interface CustomerLocks {
  mobile: boolean;
  nameAndDob: boolean;
  ids: boolean;
}

export interface Customer {
  id: number;
  customerNo: string;
  name: string;
  mobile: string;
  gender: string;
  dob: string;
  dobLabel: string;
  age: number;
  pan: string | null;
  pin: string;
  village: string;
  branch: string;
  officer: string;
  capturedAt: string;
  kycStatus: string;
  /** true: that field is read-only in the form. */
  locked: CustomerLocks;
}

export interface ConsentRecord {
  type: ConsentType;
  version: string;
  givenAt: string;
  readAloud: boolean;
}

export interface Consent {
  verifiedAt: string;
  items: ConsentRecord[];
}

export interface Aadhaar {
  verifiedAt: string;
  aadhaarLast4: string;
  mode: string;
  name: string;
  dob: string;
  /** Code ("F"), unlike customer.gender which is the label. */
  gender: string;
  address: string;
  hasPhoto: boolean;
}

export interface LivePhoto {
  /** Upload answers 200 even when false: then show Retake. */
  matched: boolean;
  score: number;
  pass: number;
  livenessPassed: boolean;
  takenAt: string;
  latitude?: number | null;
  longitude?: number | null;
}

export interface Personal extends Omit<PersonalBody, 'alternate'> {
  alternate: string | null;
}

export interface Address extends AddressBody {
  district: string;
  fromAadhaar: boolean;
  saved: boolean;
}

export interface OtherKyc {
  voterId: string | null;
  pan: string | null;
  panVerified: boolean;
}

export type DocumentStatus = 'missing' | 'uploaded' | 'notNeeded';

export interface CustomerDocument {
  type: string;
  name: string;
  required: boolean;
  status: DocumentStatus;
  documentId?: number;
  fileName?: string;
  uploadedAt?: string;
}

export interface Guardrail {
  key: string;
  ok: boolean;
  text: string;
  note: string | null;
}

export interface CreditCheck {
  status: string;
  eligible: boolean;
  /** null for a new-to-credit customer: show "No score". */
  score: number | null;
  lenders: number;
  outstanding: number;
  enquiries: number;
  clean: boolean;
  guardrails: Guardrail[];
  /** Shown when not eligible. */
  title: string | null;
  description: string | null;
}

export interface ApplicationRef {
  id: number;
  applicationNo: string;
  status: string;
}

/** GET /customers/:id and every onboarding save return this. Steps not done yet are null. */
export interface CustomerFile {
  customer: Customer;
  steps: OnboardingStep[];
  doneCount: number;
  totalSteps: number;
  progress: string;
  /** null when onboarding stops (e.g. credit check failed). */
  nextAction: NextAction | null;
  eligibilityStatus: EligibilityStatus;
  consent: Consent | null;
  aadhaar: Aadhaar | null;
  livePhoto: LivePhoto | null;
  personal: Personal | null;
  address: Address | null;
  otherKyc: OtherKyc | null;
  documents: CustomerDocument[];
  creditCheck: CreditCheck | null;
  application: ApplicationRef | null;
  vendorMode: string;
}

/** 5: 201 new, 200 with resumed true when this agent started the customer before. */
export interface CreateCustomerResponse extends CustomerFile {
  resumed: boolean;
}

/** 14: PAN saves even when wrong; panMessage says why, else null. */
export interface KycIdsResponse extends CustomerFile {
  panMessage: string | null;
}

/** 16. */
export interface CreditCheckResponse extends CustomerFile {
  reusedReport: boolean;
}

export interface DocumentUploadArgs {
  type: DocumentType;
  file: UploadFile;
}
