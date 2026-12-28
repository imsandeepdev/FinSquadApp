/** Payout · center declaration (56, 57). */
import type { PadSignature } from '../loan';

export type Language = 'en' | 'hi';

export interface CenterDeclaration {
  center: { id: number; name: string; code: string | null };
  texts: Record<Language, { version: string; points: string[] }>;
  /** Of those ticked present, the first one in this list signs for the center. Empty: no group has passed its GRT yet. */
  members: { customerId: number; name: string; group: string }[];
  /** false: nothing to sign now (signed already, or the panel has switched the declaration off). */
  needed: boolean;
  loans: { applicationId: number; applicationNo: string; name: string; amount: number; covered: boolean }[];
  last: { signedAt: string; signedBy: string; membersPresent: number; memberCount: number } | null;
}

export interface DeclarationBody {
  language: Language;
  version: string;
  membersPresent: number[];
  /** Needed in every language. */
  readAloud: true;
  signature: PadSignature;
}

// ---------- 58. Payouts ----------
