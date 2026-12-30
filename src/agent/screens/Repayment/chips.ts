/** Chips shared by the loan, Collect and the center meeting: the customer's promise and the Autopay result (59, 60, 70). */
import { formatMoney } from '../../../common/utils/format';
import { fromApiDate } from '../../../reduxSaga/Helper/common/apiHelper';
import { LoanPromise } from '../../../reduxSaga/TypeRequest/collect';

/** OPEN: the day is ahead; BROKEN (red): it passed unpaid; KEPT: paid by then. */
export const PROMISE_TONE: Record<LoanPromise['status'], 'warning' | 'danger' | 'success'> = { OPEN: 'warning', BROKEN: 'danger', KEPT: 'success' };

/** "Promised ₹326 by 26/12/2026", with "· broken" / "· kept" once the server knows. */
export const promiseLabel = (p: Pick<LoanPromise, 'amount' | 'date'> & { status?: LoanPromise['status'] }) =>
  `Promised ${formatMoney(p.amount)} by ${fromApiDate(p.date)}${p.status === 'BROKEN' ? ' · broken' : p.status === 'KEPT' ? ' · kept' : ''}`;

/** The Autopay chip: SENT = at the bank (take no money), FAILED = collect it here. PAID needs none. */
export const autopayChip = (a: { status: string } | null | undefined) =>
  a?.status === 'SENT' ? { label: 'Autopay at the bank', tone: 'info' as const, icon: 'clock' as const }
  : a?.status === 'FAILED' ? { label: 'Autopay failed', tone: 'danger' as const, icon: 'alert' as const }
  : null;
