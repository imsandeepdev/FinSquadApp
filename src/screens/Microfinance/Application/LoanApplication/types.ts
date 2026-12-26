import { InsuranceCover } from '../../../../reduxSaga/TypeRequest/loan';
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
  /** Only the last 4 digits of the Aadhaar number: the whole number is never typed here. */
  aadhaarLast4: string;
}

export interface NomineeValues {
  name: string;
  relation: string;
  /** DD/MM/YYYY. */
  dob: string;
  mobile: string;
  aadhaarLast4: string;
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
  /** 0 = not chosen yet: no tenure is chosen for the agent. */
  tenureMonths: number;
  frequency: Frequency;
  purpose: string;
  purposeNote: string;
  insuranceCover: InsuranceCover;
  coApplicant: CoApplicantValues;
  sameNominee: boolean;
  nominee: NomineeValues;
  utilisation: UtilisationValues;
}
