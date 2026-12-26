/** Loan helpers: income result, scheme amounts, confirmation consents and blockers. */
import { fromApiDate } from '../common/apiHelper';
import {
  ApplicationFlag,
  IncomeAssessment,
  LoanConsentText,
  PadSignature,
  Scheme,
  Witness,
} from '../../TypeRequest/loan';

// ---------- Income (17, 18) ----------

/** 18 answers 200 even when refused: true when the saved assessment is not eligible. */
export const incomeRefused = (income: Pick<IncomeAssessment, 'result'> | null | undefined) => income?.result.eligible === false;

/** Messages of the rules the household failed (HOUSEHOLD_INCOME_ABOVE_CAP, ...), for the result card. */
export const failedIncomeRules = (income: Pick<IncomeAssessment, 'result'> | null | undefined) => income?.result.failedRules ?? [];

// ---------- Loan application (19, 20) ----------

/** Why a scheme cannot be chosen (shown on its closed tile), or null: it starts later, or the income does not reach its minimum. */
export const schemeClosed = (s: Scheme): string | null =>
  s.startsOn ? `Starts ${fromApiDate(s.startsOn)}` : s.eligibleAmount > 0 && s.eligibleAmount >= s.minAmount ? null : 'Not eligible';

export const eligibleSchemes = (schemes: Scheme[] | null | undefined) => (schemes ?? []).filter(s => !schemeClosed(s));

/** Credit-life premium for an amount: a share of the loan or a fixed ₹ amount; null when the scheme has no insurance. */
export const insurancePremium = (s: Scheme | null | undefined, amount: number): number | null =>
  s?.insuranceAmount != null ? s.insuranceAmount : s?.insurancePercent != null ? Math.round((amount * s.insurancePercent) / 100) : null;

/** The covers the agent may choose, each with its price for this amount. An older server has only the one premium: SINGLE. */
export const insuranceOptions = (s: Scheme | null | undefined, amount: number): { cover: 'SINGLE' | 'DOUBLE'; premium: number }[] => {
  if (s?.insuranceCovers) return s.insuranceCovers.map(c => ({ cover: c.cover, premium: c.amount ?? Math.round((amount * (c.percent ?? 0)) / 100) }));
  const premium = insurancePremium(s, amount);
  return premium === null ? [] : [{ cover: 'SINGLE', premium }];
};

/** "FATHER_IN_LAW" -> "Father in law": 19 sends relation codes without a label. */
export const relationLabel = (code: string | null | undefined) => {
  const t = (code ?? '').toLowerCase().replace(/_/g, ' ');
  return t.charAt(0).toUpperCase() + t.slice(1);
};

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
