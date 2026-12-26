/** Onboarding · mobile OTP and consents (7, 8). */
import { ConsentType } from '../master/masterTypes';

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

export interface OtpSendResponse {
  sentTo: string;
  expiresInSeconds: number;
  resendAfterSec: number;
  /** MOCK or LIVE. */
  source: string;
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
