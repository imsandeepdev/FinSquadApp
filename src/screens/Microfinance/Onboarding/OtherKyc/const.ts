export const VOTER_RE = /^[A-Z]{3}[0-9]{7}$/;

/** Voter ID shown as "XXX7731". */
export const maskVoter = (v: string) => (VOTER_RE.test(v) ? `XXX${v.slice(-4)}` : v);
