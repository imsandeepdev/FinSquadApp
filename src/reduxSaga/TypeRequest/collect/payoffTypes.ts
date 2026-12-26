/** Collection · pay-off: close the loan early (67, 68). */
import { LoanAccount, PaymentBody, PaymentResponse } from './collectionTypes';

/** 67. Valid for `asOf` (today) only; every figure is the server's. */
export interface PayoffQuote {
  loanId: number;
  loanNo: string;
  asOf: string;
  principal: number;
  /** Interest up to today, the running instalment only for the days used. */
  interest: number;
  /** The interest not charged: the customer's saving. */
  interestWaived: number;
  /** Part of it that was already due. */
  dueNow: number;
  /** Always 0: paying early costs nothing. */
  charges: number;
  /** Take exactly this. */
  total: number;
  instalmentsLeft: number;
  /** The Autopay mandate is cancelled before the money is taken. */
  autopayCancelled: boolean;
}

/** 68. The body of 61 with amount = total of 67. */
export type PayoffBody = Omit<PaymentBody, 'promise' | 'payoff'>;

/** What the pay-off sheet fills; the saga adds the clientRef. */
export type PayoffForm = Omit<PayoffBody, 'clientRef'>;

/** 68. The loan comes back CLOSED with closedReason PAID_OFF. */
export type PayoffResponse = PaymentResponse & { loan: LoanAccount };
