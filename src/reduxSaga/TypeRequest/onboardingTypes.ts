/** Customer onboarding: APIs 5, 7 to 16, the customer file, edit, documents. */
import { UploadFile } from '.';
import type { IncomeAssessment, LoanFrequency, SavedCoApplicant, SavedNominee, UtilisationBody } from './loanTypes';
import { ConsentType, FieldLevels } from './masterTypes';

// ---------- Requests ----------

/** 5. pan follows lookups.fields.pan (left out when blank), the rest is required. dob is "DD/MM/YYYY", age 18 to 60. */
export interface CreateCustomerBody {
  name: string;
  mobile: string;
  gender: string;
  dob: string;
  pan?: string;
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

/** 12. Optional keys follow the file's `fields`: blank ones are left out, hidden ones keep their saved value. earning cannot exceed household. */
export interface PersonalBody {
  gender: string;
  marital?: string;
  relation: string;
  relativeName: string;
  mother?: string;
  education?: string;
  occupation?: string;
  alternate?: string;
  household?: number;
  earning?: number;
}

/** 13. postOffice, years and residence follow the file's `fields`. When permanent differs: sameAsCurrent false and the full address in one line. */
export interface AddressBody {
  house: string;
  village: string;
  postOffice?: string;
  pin: string;
  state: string;
  years?: number;
  residence?: string;
  sameAsCurrent: boolean;
  permanent: string | null;
}

/** 14. Only what changed: a key left out keeps the saved number, pan '' clears it. The PAN follows the file's `fields.pan`. */
export interface KycIdsBody {
  voterId?: string;
  pan?: string;
}

/**
 * 15. A document's `type` exactly as the server sent it (voterFront, PAN, HOUSE_PHOTO, ...): the panel decides the list.
 * GET .../documents/:type/file also serves aadhaarPhoto and livePhoto.
 */
export type DocumentType = string;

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
  | 'APPLICATION_HUB'
  | 'PRE_DISBURSEMENT'
  | 'LOAN_ACCOUNT';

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
  /** The language the texts were shown in: the Aadhaar screen asks for the same one. */
  language?: string;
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

/** The saved form; null for what is not filled yet. */
export type Personal = { [K in keyof Required<PersonalBody>]: PersonalBody[K] | null };

export interface Address extends Omit<AddressBody, 'house' | 'postOffice' | 'years' | 'residence'> {
  house: string | null;
  postOffice: string | null;
  years: number | null;
  residence: string | null;
  district: string | null;
  fromAadhaar: boolean;
  saved: boolean;
}

export interface OtherKyc {
  voterId: string | null;
  pan: string | null;
  panVerified: boolean;
}

/** accepted / rejected: reviewed by the credit team (reject carries `reason`); expired: too old, a new one is needed. */
export type DocumentStatus = 'missing' | 'uploaded' | 'accepted' | 'rejected' | 'expired';

/** One line of the document list: onboarding (file.documents), a scheme (19) or the loan (file.loanDocuments). */

export interface CustomerDocument {
  type: DocumentType;
  name: string;
  /** What to photograph. */
  note?: string | null;
  category?: string;
  required: boolean;
  /** The Voter ID, asked of every customer. */
  kyc?: boolean;
  /** "JPEG", "PNG", "PDF". */
  formats?: string[];
  maxSizeMb?: number;
  /** Send latitude and longitude with the upload. */
  geoTagged?: boolean;
  status: DocumentStatus;
  /** Why it was rejected. */
  reason?: string | null;
  meta?: string;
  documentId?: number;
  fileName?: string;
  mimeType?: string;
  sizeBytes?: number;
  uploadedAt?: string;
  reviewedBy?: string | null;
  location?: { latitude: number; longitude: number } | null;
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
  /** Older than 30 days: run 16 again before the income or the confirmation. */
  expired?: boolean;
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

/** DECLINED: the customer did not want the loan (39). */
export type DecisionOutcome = 'SENT_BACK' | 'SANCTIONED' | 'REJECTED' | 'DECLINED';

/** What the credit team decided on the web panel (stage 7); null in the file before that. */
export interface CreditDecision {
  outcome: DecisionOutcome;
  applicationNo: string;
  at: string;
  /** null on REJECTED and DECLINED. */
  by: string | null;
  /** SENT_BACK: credit's note. REJECTED: what the customer was told. */
  reason: string | null;
  // SANCTIONED only
  requestedAmount?: number;
  requestedTenureMonths?: number;
  sanctioned?: { amount: number; tenureMonths: number; interestRate: number; instalment: number; validUntil: string };
  conditions?: { id: number; text: string; stage?: string; status?: string }[];
  /** Credit approved other terms: the customer accepts a revised KFS (36 to 38). */
  revisedKfsRequired?: boolean;
  /** REJECTED only: the end of the 30-day cool-off. */
  newApplicationAfter?: string | null;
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
  /** What OTHER_KYC asks, as the panel sets it. */
  documents: CustomerDocument[];
  /** The chosen scheme's documents; null until the loan application is saved. */
  loanDocuments?: CustomerDocument[] | null;
  /** Levels of the personal, address, PAN and income fields. */
  fields?: FieldLevels;
  creditCheck: CreditCheck | null;
  /** 18. null until the first income save. */
  income: IncomeAssessment | null;
  application: ApplicationRef | null;
  /** Stages 3 to 6, null until done. */
  loanApplication: LoanApplicationSummary | null;
  center: CenterSummary | null;
  group: GroupSummary | null;
  confirmation: ConfirmationSummary | null;
  /** The running loan (60); null before the payout and after the loan is closed. */
  loanAccountId?: number | null;
  decision?: CreditDecision | null;
  vendorMode: string;
}

/** Stage 3 in the file: the saved form (20) and its quote. */
export interface LoanApplicationSummary {
  productId?: number;
  productCode?: string;
  productName?: string;
  amount?: number;
  tenureMonths?: number;
  frequency?: LoanFrequency;
  purpose?: string;
  purposeNote?: string | null;
  insurance?: boolean;
  instalment?: number;
  coApplicant?: SavedCoApplicant | null;
  nominee?: SavedNominee | null;
  utilisation?: { [K in keyof UtilisationBody]: UtilisationBody[K] | null } | null;
}

/** Stage 4 in the file: the customer's center (26). */
export interface CenterSummary {
  id?: number;
  code?: string;
  name?: string;
  status?: string;
  meetingFrequency?: LoanFrequency;
  meetingDay?: number;
  meetingTime?: string;
  village?: string;
}

/** Stage 5 in the file: the customer's group (31). */
export interface GroupSummary {
  id?: number;
  code?: string | null;
  name?: string;
  /** Forming, CGT, GRT requested, GRT scheduled, Active, GRT failed. */
  status?: string;
  memberCount?: number;
}

/** Stage 6 in the file: the accepted KFS (38). */
export interface ConfirmationSummary {
  kfsId?: number;
  acceptedAt?: string;
  language?: string;
  sha256?: string;
  signatures?: { role: string; name: string; mode: string; signedAt: string }[];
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
  /** Sent when the document is geoTagged. */
  latitude?: number;
  longitude?: number;
}
