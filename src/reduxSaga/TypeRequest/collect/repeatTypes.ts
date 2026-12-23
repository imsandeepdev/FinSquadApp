/** Collection · repeat loan (75, 76): the next loan of a customer who repaid. */

export interface RepeatCheck {
  /** repaid, approved, on_time, attendance, kyc, group; kyc_limit only when it fails. */
  key: string;
  label: string;
  ok: boolean;
  detail: string | null;
  /** The screen that completes what the KYC still lacks. */
  screen?: string | null;
}

/** 75. Show "Start repeat loan" only when canStart. */
export interface RepeatOffer {
  loanId: number;
  loanNo: string;
  customer: { id: number; name: string };
  group: string | null;
  center: string | null;
  centerCode: string | null;
  cycle: number;
  scheme: string | null;
  /** The most this cycle allows on the last scheme; the household income decides the final amount. */
  limit: number;
  limitNote: string | null;
  previous: { cycle: number; amount: number; closedAt: string | null; instalments: number; maxDaysLate: number; attendancePercent: number | null };
  checks: RepeatCheck[];
  eligible: boolean;
  /** Why it cannot start although the rules are met (another application open, a refusal not long ago). */
  blocked: string | null;
  /** The consent is over 90 days old: take the OTP and consents again (6 to 8) first. */
  consentNeeded: boolean;
  canStart: boolean;
  /** The stage it starts at (2). */
  startsAt: number;
  skipped: string[];
}
