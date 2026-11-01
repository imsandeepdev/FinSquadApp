import { IconName } from '../../../../components';

export interface Scheme {
  value: string;
  name: string;
  icon: IconName;
  min: number;
  max: number;
  /** Allowed tenures in months. */
  tenures: number[];
}

export interface Nominee {
  name: string;
  /** DD/MM/YYYY. */
  dob: string;
  relation: string;
  mobile: string;
  guardianName: string;
  guardianRelation: string;
}

export interface Utilisation {
  asset: string;
  /** Digits only; formatted on display. */
  quotation: string;
  own: string;
  supplier: string;
  extraIncome: string;
}
