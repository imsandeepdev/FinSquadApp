/** Loan helpers: income result, scheme amounts, confirmation consents and blockers. */
import { ApiError } from '../TypeRequest';
import { hasCode } from './apiHelper';
import {
  ApplicationFlag,
  ConfirmationBlocker,
  IncomeAssessment,
  LoanConsentText,
  PadSignature,
  Scheme,
  Witness,
} from '../TypeRequest/loanTypes';

// ---------- Income (17, 18) ----------

/** 18 answers 200 even when refused: true when the saved assessment is not eligible. */
export const incomeRefused = (income: Pick<IncomeAssessment, 'result'> | null | undefined) => income?.result.eligible === false;

/** Messages of the rules the household failed (HOUSEHOLD_INCOME_ABOVE_CAP, ...), for the result card. */
export const failedIncomeRules = (income: Pick<IncomeAssessment, 'result'> | null | undefined) => income?.result.failedRules ?? [];

// ---------- Loan application (19, 20) ----------

/** Schemes the income allows (eligibleAmount above 0 and at least the minimum). */
export const eligibleSchemes = (schemes: Scheme[] | null | undefined) =>
  (schemes ?? []).filter(s => s.eligibleAmount >= s.minAmount && s.eligibleAmount > 0);

/**
 * Why an amount is not allowed for a scheme, or null when it is: from the minimum, in its steps, up to eligibleAmount.
 * Mirrors the server so the agent sees the problem before saving.
 */
export const amountProblem = (scheme: Scheme | null | undefined, amount: number): string | null => {
  if (!scheme) return 'Choose a scheme.';
  if (!Number.isFinite(amount) || amount <= 0) return 'Enter the loan amount.';
  if (amount < scheme.minAmount) return `At least ₹${scheme.minAmount.toLocaleString('en-IN')}.`;
  if (amount > scheme.eligibleAmount) return `At most ₹${scheme.eligibleAmount.toLocaleString('en-IN')} for this household.`;
  if ((amount - scheme.minAmount) % scheme.amountStep !== 0) return `In steps of ₹${scheme.amountStep.toLocaleString('en-IN')}.`;
  return null;
};

/** 20: the UTILISATION_GAP warning (loan above quotation less own contribution), if any. */
export const utilisationGap = (flags: ApplicationFlag[] | null | undefined) => flags?.find(f => f.code === 'UTILISATION_GAP');

// ---------- Pad signatures (33 pledge, 38 confirmation) ----------

/** Witness labels the signature sheet offers -> API codes (THUMB needs one). */
const WITNESS_BY_LABEL: Record<string, Witness> = {
  'Group leader': 'GROUP_LEADER',
  'Center leader': 'CENTER_LEADER',
  'Field officer': 'FIELD_OFFICER',
};
export const WITNESS_LABELS = Object.keys(WITNESS_BY_LABEL);

/** The signature sheet's result -> PadSignature; null when the pad image could not be read (sign again). */
export const padSignature = (r: { mode: 'sign' | 'thumb'; witness?: string; image?: string }): PadSignature | null =>
  !r.image
    ? null
    : { image: r.image, mode: r.mode === 'thumb' ? 'THUMB' : 'SIGN', ...(r.mode === 'thumb' ? { witness: WITNESS_BY_LABEL[r.witness ?? ''] } : {}) };

// ---------- Loan confirmation (36 to 39) ----------

/** Consents of 36 not yet given (type + the version 36 sent). */
export const missingLoanConsents = (given: { type: string; version: string }[], required: LoanConsentText[]) =>
  required.filter(r => !given.some(g => g.type === r.type && g.version === r.version));

/** All consents of 36, ticked, in the shape 38 takes. */
export const allLoanConsents = (required: LoanConsentText[]) => required.map(({ type, version }) => ({ type, version }));

/** What still blocks the confirmation: 36 `errors`, or 37 / 38 SUBMIT_BLOCKED `details.errors`. */
export const confirmationBlockers = (error: ApiError | null | undefined): ConfirmationBlocker[] => {
  if (!hasCode(error, 'SUBMIT_BLOCKED')) return [];
  const list = error?.details?.errors;
  return Array.isArray(list) ? (list as ConfirmationBlocker[]) : [];
};
