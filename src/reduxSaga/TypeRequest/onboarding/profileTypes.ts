/** Onboarding · personal details and address (12, 13). */

/** 12. Optional keys follow the file's `fields`: blank ones are left out, hidden ones keep their saved value. earning cannot exceed household. */
export interface PersonalBody {
  gender: string;
  marital?: string;
  /** Both left out when `fields.relation` is hidden, or optional and blank. */
  relation?: string;
  relativeName?: string;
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

/** The saved form; null for what is not filled yet. */
export type Personal = { [K in keyof Required<PersonalBody>]: PersonalBody[K] | null };

export interface Address extends Omit<AddressBody, 'house' | 'postOffice' | 'years' | 'residence'> {
  house: string | null;
  postOffice: string | null;
  years: number | null;
  residence: string | null;
  district: string | null;
  fromAadhaar: boolean;
  /** The permanent address is the one of the card, because the customer lives elsewhere now. */
  permanentFromAadhaar?: boolean;
  saved: boolean;
}
