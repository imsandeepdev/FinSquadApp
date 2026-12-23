/** Collection and cash helpers: ids for money saves, counted notes, call hours. */
import type { DenominationCounts } from '../../../components/DenominationGrid';
import { Denominations } from '../../TypeRequest/collect';

/** Answers that prove nothing was saved. Every other failure may hide a saved payment. */
export const NOTHING_SAVED = [400, 404, 409];

/** 8 to 64 letters, digits or dashes; new for every payment or deposit. */
export const newClientRef = () => {
  const part = () => Math.random().toString(36).slice(2, 10).padEnd(8, '0');
  return `${Date.now().toString(36)}-${part()}${part()}`;
};

export const pendingPaymentKey = (userId: number, loanId: number) => `pay.${userId}.${loanId}`;
export const pendingDepositKey = (userId: number) => `deposit.${userId}`;

/** The counted notes in the shape 61 and 65 take; zero counts are left out. */
export const denominationsBody = (counts: DenominationCounts): Denominations =>
  Object.fromEntries(Object.entries(counts).map(([k, v]) => [k, Number(v) || 0] as const).filter(([, n]) => n > 0));

/** The other way round, to fill the grid with a kept deposit. */
export const denominationCounts = (d: Denominations): DenominationCounts =>
  Object.fromEntries(Object.entries(d).map(([k, v]) => [k, String(v)]));

/** Customers may be called from 9 AM to 6 PM. */
export const canCallNow = (now = new Date()) => now.getHours() >= 9 && now.getHours() < 18;
