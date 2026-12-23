/** Onboarding · credit check (16). */
import { CustomerFile } from './customerTypes';

export interface Guardrail {
  key: string;
  ok: boolean;
  text: string;
  note: string | null;
}

/**
 * Bureau result. When the bureau could not be reached only `status: 'Failed'`, `message` and `checkedAt` are set:
 * the other fields are then missing (see creditCheckDone).
 */
export interface CreditCheck {
  status: 'Completed' | 'Failed' | string;
  eligible: boolean;
  /** null for a new-to-credit customer: show "No score". */
  score: number | null;
  lenders: number;
  outstanding: number;
  enquiries: number;
  clean: boolean;
  guardrails: Guardrail[];
  /** Shown when not eligible. */
  title: string | null;
  description: string | null;
  bureau?: string;
  checkedAt?: string;
  /** Older than 30 days: run 16 again before the income or the confirmation. */
  expired?: boolean;
  /** MOCK or LIVE. */
  source?: string;
  /** Why it failed (status Failed). */
  message?: string;
}

/** 16. */
export interface CreditCheckResponse extends CustomerFile {
  reusedReport: boolean;
}
