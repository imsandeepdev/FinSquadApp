/** Collection and cash helpers: ids for money saves, counted notes, call hours, promise days. */
import type { DenominationCounts } from '../../../components/DenominationGrid';
import { ApiError } from '../../TypeRequest/common/apiTypes';
import { Denominations } from '../../TypeRequest/collect';

/** Answers that prove nothing was saved. Every other failure may hide a saved payment. */
export const NOTHING_SAVED = [400, 404, 409];

/** 400 / 404 / 409, and 68's 502 MANDATE_CANCEL_FAILED (the Autopay was not cancelled, so no money was taken). */
export const nothingSaved = (e: ApiError) => NOTHING_SAVED.includes(e.status) || e.code === 'MANDATE_CANCEL_FAILED';

/** 8 to 64 letters, digits or dashes; new for every payment or deposit. */
export const newClientRef = () => {
  const part = () => Math.random().toString(36).slice(2, 10).padEnd(8, '0');
  return `${Date.now().toString(36)}-${part()}${part()}`;
};

export const pendingPaymentKey = (userId: number, loanId: number) => `pay.${userId}.${loanId}`;
export const pendingDepositKey = (userId: number) => `deposit.${userId}`;
export const pendingFollowupKey = (userId: number, loanId: number) => `followup.${userId}.${loanId}`;

/** The counted notes in the shape 61 and 65 take; zero counts are left out. */
export const denominationsBody = (counts: DenominationCounts): Denominations =>
  Object.fromEntries(Object.entries(counts).map(([k, v]) => [k, Number(v) || 0] as const).filter(([, n]) => n > 0));

/** The other way round, to fill the grid with a kept deposit. */
export const denominationCounts = (d: Denominations): DenominationCounts =>
  Object.fromEntries(Object.entries(d).map(([k, v]) => [k, String(v)]));

/** Customers may be called from `from` to `to` ("09:00", "18:00", India time), by the phone's clock: a list can stay open for hours. */
export const canCallNow = (now = new Date(), hours: { from: string; to: string } = { from: '09:00', to: '18:00' }) => {
  const two = (n: number) => String(n).padStart(2, '0');
  const t = `${two(now.getHours())}:${two(now.getMinutes())}`;
  return t >= hours.from && t < hours.to;
};

/** 61's promise day: from tomorrow to `days` days ahead. */
export const promiseWindow = (days: number, now = new Date()) => {
  const at = (n: number) => new Date(now.getFullYear(), now.getMonth(), now.getDate() + n);
  return { min: at(1), max: at(days) };
};
