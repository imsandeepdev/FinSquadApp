/** Penny drop for Geeta Nishad returned a different spelling (mockup 184). */
export const NAME_AT_BANK = 'GITA NISAD W/O RAJU';
export const MATCH_PERCENT = 62;
export const REQUIRED_PERCENT = 80;

export const DEFAULT_IFSC = 'PUNB0414600';
export const DEFAULT_ACCOUNT = 'XXXXXX8840';
export const IFSC_PATTERN = /^[A-Z]{4}0[A-Z0-9]{6}$/;
/** Stand-in for the IFSC directory lookup. */
export const IFSC_BRANCH: Record<string, string> = {
  PUNB0414600: 'Punjab National Bank · Mohanlalganj',
  SBIN0003361: 'State Bank of India · Mohanlalganj',
};

export const ACCOUNT_TYPES = ['Savings', 'Current'];
