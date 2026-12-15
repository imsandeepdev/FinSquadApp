/** Master data: dropdown lookups (3), PIN check (4), consent texts (6). */

export interface LookupOption {
  code: string;
  label: string;
  labelHi: string;
}

export interface LanguageOption {
  label: string;
  /** "en" / "hi": sent as `language` in OTP verify (8). */
  value: string;
}

export interface LookupLimits {
  ageMin: number;
  ageMax: number;
  householdMax: number;
  faceMatchPass: number;
  maxLenders: number;
  debtCap: number;
}

/** Forms send the `label` ("Female"), never the code. */
export interface Lookups {
  gender: LookupOption[];
  marital: LookupOption[];
  education: LookupOption[];
  occupation: LookupOption[];
  relation: string[];
  residence: string[];
  states: string[];
  languages: LanguageOption[];
  limits: LookupLimits;
}

export interface Pincode {
  pincode: string;
  area: string;
  district: string;
  state: string;
  branch: string;
  /** false: show `message` under the PIN field. */
  servedByBranch: boolean;
  message: string;
}

export type ConsentType = 'bureau_pull' | 'aadhaar_ekyc' | 'terms' | 'privacy';

export interface ConsentText {
  type: ConsentType;
  version: string;
  title: string;
  text: string;
}

export interface ConsentTextsResponse {
  items: ConsentText[];
}
