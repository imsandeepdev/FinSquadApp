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
