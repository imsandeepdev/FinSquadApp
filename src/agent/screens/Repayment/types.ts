import type { DenominationCounts } from '../../../common/components';

export type PayMode = 'cash' | 'upi' | 'autopay';

/** Everything the collect sheet edits. */
export interface CollectForm {
  collected: string; // digits only
  mode: PayMode;
  upiRef: string; // digits only
  denoms: DenominationCounts;
  paidBy: string;
  reason: string;
  promiseDate: string; // DD/MM/YYYY
  /** undefined = follow the balance (audit 12.20: default = balance). */
  promiseAmount?: string;
  sms: boolean;
}

/** One loan row the field officer can collect on (meeting list or overdue list). */
export interface CollectMember {
  name: string;
  mobile: string;
  group: string;
  loanId: string;
  /** Loan principal, used to work out the outstanding after a payment. */
  principal: number;
  emiNo: string; // "1 of 24"
  emiAmount: number;
  /** What is asked today: instalment + arrears. */
  due: number;
  arrears: number;
  /** Opens the sheet with these values (a partial in progress, a UPI row, amount 0 for a promise). */
  prefill?: Partial<CollectForm>;
}

export interface Receipt {
  no: string;
  amount: number;
  mode: string;
  partial: boolean;
  instalment: string;
  customer: string;
  loanId: string;
  time: string;
  collectedBy: string;
  balanceCarried: number;
  promise?: string;
  outstanding: number;
  nextDue: string;
  sms: boolean;
}
