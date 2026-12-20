/** Payout papers: the checks made before a call, and what the server's codes mean on screen. */
import { BankAccountBody, CoApplicant, PaperItem, PayoutPapers } from '../TypeRequest/payoutTypes';

const ACCOUNT_RE = /^\d{9,18}$/;
const IFSC_RE = /^[A-Z]{4}0[A-Z0-9]{6}$/;
export const VPA_RE = /^[\w.-]{2,}@[a-zA-Z][\w.-]+$/;

/** 48 answers a wrong format with a plain message and no field, so the form checks it first. Message per field. */
export const bankErrors = (b: BankAccountBody, again: string) => ({
  accountNumber: ACCOUNT_RE.test(b.accountNumber) ? '' : 'An account number has 9 to 18 digits.',
  again: again === b.accountNumber ? '' : 'The two account numbers are not the same.',
  ifsc: IFSC_RE.test(b.ifsc) ? '' : 'An IFSC has 11 characters, like SBIN0001234.',
  accountHolderName: b.accountHolderName.trim() ? '' : 'Enter the name on the account.',
});

/** The row the officer must do now: theirs, open, and with something to open. */
export const officerTask = (papers: PayoutPapers, known: (action: string) => boolean): PaperItem | undefined =>
  papers.payoutStarted ? undefined : papers.items.find(i => i.owner === 'officer' && i.status !== 'done' && !!i.action && known(i.action));

/** An agreement or Autopay link that is still waiting: it can be sent again, not started again. */
export const agreementPending = (p: PayoutPapers) => p.agreement?.status === 'Pending';
export const mandatePending = (p: PayoutPapers) => p.mandate?.status === 'Initiated';

/** What is left to say when the co-applicant has no next step. */
export const coApplicantLine = (c: CoApplicant) =>
  c.done ? 'Consent, Aadhaar and credit report are done.' : c.credit.waitingForCredit || c.credit.done ? 'The credit team decides on the report. Nothing to do for you.' : 'Nothing to do for you now.';
