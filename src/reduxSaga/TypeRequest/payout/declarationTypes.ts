/** Payout · center declaration (56, 57). */
import type { PadSignature } from '../loan';
import { Language } from './coApplicantTypes';

export interface CenterDeclaration {
  center: { id: number; name: string; code: string | null };
  /** null: nobody can sign yet (no group of the center passed its GRT). */
  leader: { customerId: number; name: string } | null;
  texts: Record<Language, { version: string; points: string[] }>;
  members: { customerId: number; name: string; group: string; leader: boolean }[];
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
