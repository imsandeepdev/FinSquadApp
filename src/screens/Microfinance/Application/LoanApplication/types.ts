import { Frequency } from './utils';

export interface CoApplicantValues {
  name: string;
  /** Server code (HUSBAND, ...). */
  relation: string;
  /** DD/MM/YYYY. */
  dob: string;
  /** Blank = the saved own number, else the borrower's. */
  mobile: string;
  /** Drops the saved own number: the borrower's is used again. */
  sharesBorrowerMobile: boolean;
  /** A code of lookups.occupation. */
  occupation: string;
}

export interface NomineeValues {
  name: string;
  relation: string;
  /** DD/MM/YYYY. */
  dob: string;
  mobile: string;
}

/** Digits only for the amounts; formatted on display. Keys as the API names them, so levels and server errors match. */
export interface UtilisationValues {
  assetOrActivity: string;
  quotationAmount: string;
  ownContribution: string;
  supplierName: string;
  expectedExtraIncome: string;
}

/** Everything the agent fills on LOAN_APPLICATION. */
export interface LoanForm {
  productId: number;
  amount: number;
  tenureMonths: number;
  frequency: Frequency;
  purpose: string;
  purposeNote: string;
  insurance: boolean;
  coApplicant: CoApplicantValues;
  sameNominee: boolean;
  nominee: NomineeValues;
  utilisation: UtilisationValues;
}
