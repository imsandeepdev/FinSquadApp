/** Onboarding · Aadhaar KYC (9, 10). */
import { ConsentGiven } from './consentTypes';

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

export interface AadhaarOtpResponse {
  /** Needed by API 10. */
  verificationId: number;
  aadhaarLast4: string;
  resendAfterSec: number;
}

/** Whom the card names (W/O, D/O, S/O). */
export interface AadhaarCareOf {
  relation: 'Husband' | 'Father' | null;
  name: string;
}

/** 90: what the Aadhaar says about a new customer, to check with her. Nothing of it can be changed; a null line is not shown. */
export interface AadhaarPerson {
  name: string;
  dob: string;
  dobLabel: string;
  age: number | null;
  gender: string | null;
  careOf: AadhaarCareOf | null;
  aadhaarLast4: string;
  /** Data URL. Shown, never kept on the phone. */
  photo: string | null;
  address: { house: string | null; village: string | null; postOffice: string | null; district: string | null; state: string | null; pin: string | null };
}

/** 90. No customer is made yet: `verificationId` and the customer's own mobile go to 5 for that. */
export interface AadhaarCard {
  verificationId: number;
  person: AadhaarPerson;
  /** served false: the branch does not serve the PIN of the card; ask where she lives now and send `pin` and `village` with 5. */
  place: { served: boolean; message: string | null };
  /** The age is outside the policy: stop here. */
  problem: string | null;
  /** This person is the officer's own customer already: open that file. */
  customer: { id: number; name: string } | null;
}

export interface Aadhaar {
  verifiedAt: string;
  aadhaarLast4: string;
  mode: string;
  name: string;
  dob: string;
  /** Code ("F"), unlike customer.gender which is the label. */
  gender: string;
  /** Fills the personal details (husband or father and the name). */
  careOf?: AadhaarCareOf | null;
  address: string | null;
  hasPhoto: boolean;
}
