/** Payout · the customer’s loans (40). */

export type CustomerLoanStatus = 'RUNNING' | 'OVERDUE' | 'APPROVED' | 'PAID_OUT' | 'CLOSED';

/** One LoanSetu loan of the person, whoever filed it. The figures are null while there is no loan account: never show 0 then. */
export interface CustomerLoan {
  applicationId: number;
  applicationNo: string;
  loanNo: string | null;
  product: string;
  status: CustomerLoanStatus;
  amount: number;
  instalment: number | null;
  frequency?: string;
  instalments?: number | null;
  instalmentsPaid?: number | null;
  paid: number | null;
  outstanding: number | null;
  leftToPay?: number | null;
  overdue: number | null;
  nextDueDate: string | null;
  officer: string | null;
  branch?: string | null;
}

export interface CustomerLoans {
  customerId: number;
  items: CustomerLoan[];
  totals: { running: number; amount: number; outstanding: number; overdue: number; instalmentPerMonth: number };
  /** The last credit report in total; null without one. */
  otherLenders: { lenders: number; outstanding: number; instalmentPerMonth: number; overdue: number; checkedAt: string } | null;
}

// ---------- 41 to 46. Co-applicant ----------
