/** Customer onboarding: APIs 5, 7 to 16, the customer file, edit, documents. */
import { UploadFile } from '.';
import type { IncomeAssessment } from './loanTypes';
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

/** 14. Voter ID required (3 letters, 7 digits). PAN optional: leave the key out to keep the saved PAN, '' clears it. */
export interface KycIdsBody {
  voterId: string;
  pan?: string;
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
  /** MOCK or LIVE. */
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
  | 'INCOME_ASSESSMENT'
  | 'LOAN_APPLICATION'
  | 'CENTER'
  | 'GROUP'
  | 'LOAN_CONFIRMATION'
  | 'APPLICATION_HUB';

export interface NextAction {
  step: string;
  screen: OnboardingScreen;
  text: string;
  hint: string | null;
}

export type StepStatus = 'done' | 'current' | 'pending' | 'failed' | 'blocked';

export interface OnboardingStep {
  key: string;
  label: string;
  title: string;
  status: StepStatus;
  at: string | null;
  note?: string;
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
  /** Short line under the name (what to photograph). */
  meta?: string;
  documentId?: number;
  fileName?: string;
  mimeType?: string;
  sizeBytes?: number;
  uploadedAt?: string;
}

export interface Guardrail {
  key: string;
  ok: boolean;
  text: string;
  note: string | null;
}

/**
 * Bureau result. When the bureau could not be reached only `status: 'Failed'`, `message` and `checkedAt` are set:
 * the other fields are then missing (see creditCheckDone).
 */
export interface CreditCheck {
  status: 'Completed' | 'Failed' | string;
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
  bureau?: string;
  checkedAt?: string;
  /** MOCK or LIVE. */
  source?: string;
  /** Why it failed (status Failed). */
  message?: string;
}

export interface ApplicationRef {
  id: number;
  applicationNo: string;
  /** Draft, Submitted, Cancelled, ... */
  status: string;
  submittedAt?: string | null;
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
  /** 18. null until the first income save. */
  income: IncomeAssessment | null;
  application: ApplicationRef | null;
  /** Summaries of stages 3 to 6, null until done. Not documented field by field: every field is optional. */
  loanApplication: LoanApplicationSummary | null;
  center: CenterSummary | null;
  group: GroupSummary | null;
  confirmation: ConfirmationSummary | null;
  vendorMode: string;
}

/** Stage 3 in the file: the saved form (20) and its quote. */
export interface LoanApplicationSummary {
  productId?: number;
  amount?: number;
  tenureMonths?: number;
  frequency?: string;
  purpose?: string;
  [key: string]: unknown;
}

/** Stage 4 in the file: the customer's center (26). */
export interface CenterSummary {
  id?: number;
  code?: string;
  name?: string;
  [key: string]: unknown;
}

/** Stage 5 in the file: the customer's group (31). */
export interface GroupSummary {
  id?: number;
  code?: string | null;
  name?: string;
  /** Forming, CGT, GRT requested, GRT scheduled, Active, GRT failed. */
  status?: string;
  [key: string]: unknown;
}

/** Stage 6 in the file: the accepted KFS (38). */
export interface ConfirmationSummary {
  kfsId?: number;
  acceptedAt?: string;
  language?: string;
  sha256?: string;
  [key: string]: unknown;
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
