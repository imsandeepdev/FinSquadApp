import type { DenominationCounts } from '../../../../components';
import { CASHIER } from '../../mock';
import { CASH_IN_HAND } from '../Collect/const';

export const SUMMARY = {
  collected: 13680,
  due: 18240,
  paid: 14,
  members: 20,
  cash: 7590,
  upi: 2918,
  autopay: 3172,
  partial: 2,
  notPaid: 4,
  absent: 2,
  attendance: 90,
};

/** The notes the officer counted in the demo: 13x500 + 4x200 + 2x100 + 1x50 + 2x20 = ₹7,590. */
export const COUNTED: DenominationCounts = { '500': '13', '200': '4', '100': '2', '50': '1', '20': '2' };

export const LOCK_NOTE = 'After closing, payments are recorded as late collections.';

/** Cash carried from Bhatpur plus this meeting's cash receipts. */
export const CASH_TO_DEPOSIT = CASH_IN_HAND.amount + SUMMARY.cash;

export const DEPOSIT = {
  closedAt: '10:58',
  depositedAt: '13:40',
  reference: 'DEP-1208-031',
  handedTo: [CASHIER.name],
};

export const DEPOSIT_TO = [
  { label: 'Branch cashier', value: 'branch' },
  { label: 'Bank', value: 'bank' },
];
