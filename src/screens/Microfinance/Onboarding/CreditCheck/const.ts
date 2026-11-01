import { formatINR } from '../../../../utils/format';
import { CUSTOMER } from '../const';

/** 'ineligible' shows the "Not eligible" state that names the broken rule. */
export type Scenario = 'eligible' | 'ineligible';

/** Microfinance guardrails (spec M20). */
export const RULES = { maxLenders: 3, debtCap: 200000 };

export interface Bureau {
  score: number;
  /** Other microfinance lenders the customer already has (LoanSetu not counted). */
  lenders: number;
  outstanding: number;
  enquiries: number;
  /** Any overdue, DPD or write-off in the last 24 months. */
  clean: boolean;
}

export const BUREAU: Record<Scenario, Bureau> = {
  eligible: { score: 742, lenders: 1, outstanding: 14000, enquiries: 2, clean: true },
  ineligible: { score: 712, lenders: 3, outstanding: 96000, enquiries: 5, clean: true },
};

export interface Guardrail {
  ok: boolean;
  text: string;
  note?: string;
}

export const guardrails = (b: Bureau): Guardrail[] => [
  { ok: b.lenders + 1 <= RULES.maxLenders, text: `Lenders including LoanSetu: ${b.lenders + 1}`, note: `(max ${RULES.maxLenders})` },
  {
    ok: b.outstanding <= RULES.debtCap,
    text: `MFI debt ${formatINR(b.outstanding)} · room ${formatINR(Math.max(RULES.debtCap - b.outstanding, 0))}`,
    note: `(cap ${formatINR(RULES.debtCap)})`,
  },
  { ok: b.clean, text: 'No overdue · max DPD 0 in 24 months · no write-off' },
];

/** The broken rule in plain words (no error codes on the phone). */
export const INELIGIBLE = {
  title: 'Not eligible for a group loan',
  description: `${CUSTOMER.name} already has loans from 3 other microfinance lenders. LoanSetu allows at most ${RULES.maxLenders} lenders including us, so a new loan cannot be opened.`,
};
