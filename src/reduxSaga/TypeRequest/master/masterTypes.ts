/** Master data: dropdown lookups (3), PIN check (4), consent texts (6). */

/** How the admin asks a form field: required = star, optional = may stay blank, hidden = not drawn. */
export type FieldLevel = 'required' | 'optional' | 'hidden';
/** Level per field key ("mother", "utilisation.supplierName"). A key that is missing is always required. */
export type FieldLevels = Record<string, FieldLevel>;

export interface LookupOption {
  code: string;
  label: string;
  labelHi: string | null;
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
  /** Most days late allowed in the last 24 months. */
  maxDpd?: number;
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
  /** Levels before a customer is open (NEW_CUSTOMER draws the PAN by it). */
  fields?: FieldLevels;
  /** Income screen dropdowns (18): codes, not labels, are sent. */
  income?: IncomeLookups;
}

export interface IncomeLookups {
  categories: string[];
  activityTypes: LookupOption[];
  placesOfBusiness: LookupOption[];
  seasonality: LookupOption[];
  businessIncome: LookupOption[];
  businessExpenses: LookupOption[];
  otherIncome: LookupOption[];
  householdExpenses: LookupOption[];
  periods: string[];
}

export interface Pincode {
  pincode: string;
  area: string | null;
  /** Ready-to-show label (area, city). */
  locality?: string | null;
  city?: string | null;
  district: string | null;
  state: string | null;
  /** false: the PIN cannot be served at all (notServiceableReason says why). */
  serviceable?: boolean;
  notServiceableReason?: string | null;
  branch: string | null;
  /** false: show `message` under the PIN field; only a served PIN can be saved. */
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
