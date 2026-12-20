/**
 * The fake server's part after credit's approval (40 to 66), seeded from the backend's own sample answers (moneySamples.json).
 * Payments and deposits are stored by clientRef like the real server, so a test can lose an answer and send it again.
 */
import samples from './moneySamples.json';

type Reply = [number, unknown];
const copy = <T>(x: T): any => JSON.parse(JSON.stringify(x));
const err = (status: number, code: string, error: string, extra: object = {}): Reply => [status, { error, code, ...extra }];

const fresh = () => ({
  papers: copy(samples.papers),
  co: copy(samples.coApplicant),
  declaration: copy(samples.declaration),
  loans: { customerId: 0, items: [], totals: { running: 0, amount: 0, outstanding: 0, overdue: 0, instalmentPerMonth: 0 }, otherLenders: null } as any,
  loan: copy(samples.loan),
  cash: copy(samples.cash),
  payments: new Map<string, any>(),
  deposits: new Map<string, any>(),
  /** The next payment or deposit is saved, but its answer is lost. */
  loseAnswer: false,
});
export type Money = ReturnType<typeof fresh>;
let state = fresh();
export const resetMoney = () => {
  state = fresh();
};
export const money = () => state;

const item = (key: string) => state.papers.items.find((i: any) => i.key === key);
const papersOut = (id: number) => {
  const p = state.papers;
  p.customerId = id;
  p.done = p.items.filter((i: any) => i.status === 'done').length;
  p.total = p.items.length;
  const open = p.items.find((i: any) => i.status !== 'done');
  if (p.payoutStatus.state === 'PAPERS' || p.payoutStatus.state === 'READY') {
    p.payoutStatus = { ...p.payoutStatus, state: open ? 'PAPERS' : 'READY', owner: open?.owner ?? 'operations', text: open ? `${open.label}: ${open.detail}` : 'All papers are done: Operations pays the loan', action: open?.action ?? null };
  }
  return copy(p);
};

const total = (d: Record<string, number>) => Object.entries(d).reduce((t, [k, n]) => t + (k === 'coins' ? n : Number(k) * n), 0);

const pay = (body: any): Reply => {
  const { loan } = state;
  const before = state.payments.get(body.clientRef);
  if (before) return before.amount === body.amount ? [200, { receipt: before, repeated: true, loan: copy(loan) }] : err(409, 'CLIENT_REF_USED', 'this clientRef was used for another payment');
  if (body.mode === 'CASH' && total(body.denominations ?? {}) !== body.amount) {
    const text = `The notes make ₹${total(body.denominations ?? {})}, not ₹${body.amount}`;
    return err(400, 'VALIDATION', text, { fields: { denominations: text } });
  }
  if (body.amount > loan.most) return err(409, 'AMOUNT_TOO_HIGH', `At most ₹${loan.most} now`, { fields: { amount: `At most ₹${loan.most} now` }, most: loan.most });
  const receipt = {
    id: 203 + state.payments.size, receiptNo: `RCT-0000020${3 + state.payments.size}`, amount: body.amount, mode: body.mode, reference: body.reference ?? null, paidBy: body.paidBy,
    principal: 226.06, interest: 137.94, collectedAt: '2026-12-20T13:17:00.479Z', collectedBy: { id: 19, name: 'Pinky Sharma' }, status: 'Posted', reversedAt: null, reversalReason: null,
  };
  state.payments.set(body.clientRef, receipt);
  Object.assign(loan, { status: 'ACTIVE', instalmentsPaid: 2, paid: 364, overdue: 0, missed: 0, daysLate: 0, dueToday: 0, dueNow: 0, most: 182, leftToPay: 18554.84, next: { no: 3, date: '2026-12-27', amount: 182 }, receipts: [receipt] });
  return [201, { receipt, repeated: false, loan: copy(loan) }];
};

const deposit = (form: Record<string, any>): Reply => {
  const { cash } = state;
  const saved = state.deposits.get(form.clientRef);
  if (saved) return [200, { deposit: saved, repeated: true, cash: copy(cash) }];
  const denominations = JSON.parse(form.denominations);
  const amount = total(denominations);
  if (form.to === 'BANK' && !form.file) return err(400, 'VALIDATION', 'Add the photo of the slip', { fields: { file: 'Add the photo of the slip' } });
  if (amount > cash.cashInHand) return err(409, 'DEPOSIT_ABOVE_CASH', `You counted ₹${amount}`, { fields: { denominations: `You counted ₹${amount}` } });
  if (amount < cash.cashInHand && !form.reason) return err(409, 'REASON_REQUIRED', 'Say why', { fields: { reason: 'Say why' } });
  const d = {
    ...copy(cash.deposits[0]), id: 92 + state.deposits.size, depositNo: 'DEP-00000092', amount, cashBefore: cash.cashInHand, left: cash.cashInHand - amount, reason: form.reason ?? null, denominations,
    to: form.to, reference: form.reference ?? null, status: 'PENDING', checkedBy: null, checkedAt: null, note: null,
  };
  state.deposits.set(form.clientRef, d);
  cash.cashInHand -= amount;
  cash.waiting += amount;
  cash.deposits = [d, ...cash.deposits];
  return [201, { deposit: d, repeated: false, cash: copy(cash) }];
};

/** The answer of a path of 40 to 66, 'lost' when the connection breaks after the save, or null when it is another API's path. */
export const handleMoney = (method: string, path: string, query: URLSearchParams, body: any): Reply | 'lost' | null => {
  const route = `${method} ${path}`;
  const lost = (r: Reply) => {
    if (!state.loseAnswer) return r;
    state.loseAnswer = false;
    return 'lost' as const;
  };
  if (route === 'GET /mobile/payouts') return [200, copy(query.get('status') === 'completed' ? samples.payoutsDone : samples.payouts)];
  if (route === 'GET /mobile/collections') return [200, copy(samples.collections)];
  if (route === 'GET /mobile/cash') return [200, copy(state.cash)];
  if (route === 'POST /mobile/deposits') return lost(deposit(body));

  let m = /^\/mobile\/loans\/(\d+)(\/.*)?$/.exec(path);
  if (m) {
    if (Number(m[1]) !== state.loan.loanId) return err(404, 'LOAN_ACCOUNT_NOT_FOUND', 'Loan not found');
    if (route.endsWith('/payments')) return lost(pay(body));
    if (m[2]) return [200, '<!doctype html><p>page</p>'];
    return [200, copy(state.loan)];
  }

  m = /^\/mobile\/centers\/(\d+)\/declaration$/.exec(path);
  if (m) {
    const d = state.declaration;
    d.center.id = Number(m[1]);
    if (method === 'GET') return [200, copy(d)];
    if (!body.membersPresent.includes(d.leader.customerId)) return err(400, 'VALIDATION', 'The center leader must be present', { fields: { membersPresent: 'The center leader must be present' } });
    Object.assign(d, { needed: false, last: { signedAt: '2026-12-20T13:16:59.246Z', signedBy: d.leader.name, membersPresent: body.membersPresent.length, memberCount: d.members.length } });
    Object.assign(item('center_declaration'), { status: 'done', action: null });
    return [200, copy(d)];
  }

  m = /^\/mobile\/customers\/(\d+)\/(loans|co-applicant|pre-disbursement|bank-accounts|repayment-mode|agreement|mandate|conditions)(\/.*)?$/.exec(path);
  if (!m) return null;
  const id = Number(m[1]);
  const { papers, co } = state;
  const c = co.coApplicant;
  switch (`${method} ${m[2]}${m[3] ?? ''}`) {
    case 'GET loans':
      return [200, { ...copy(state.loans), customerId: id }];
    case 'GET co-applicant':
      return [200, copy(co)];
    case 'POST co-applicant/otp/send':
      return [200, { sentTo: c.mobile, expiresInSeconds: 300, resendAfterSec: 30 }];
    case 'POST co-applicant/otp/verify':
      if (body.language === 'hi' && !body.readAloud) return err(400, 'READ_ALOUD_REQUIRED', 'read the consents out first');
      if (body.otp !== '123456') return err(400, 'OTP_INCORRECT', 'incorrect OTP', { triesLeft: 4 });
      Object.assign(c, { next: 'AADHAAR', consent: { done: true, at: 'now', language: body.language } });
      return [200, { coApplicant: copy(c) }];
    case 'POST co-applicant/aadhaar/otp':
      return [200, { verificationId: 609, aadhaarLast4: body.aadhaarNumber.slice(-4), resendAfterSec: 30 }];
    case 'POST co-applicant/aadhaar/verify':
      if (body.otp !== '123456') return err(400, 'OTP_INVALID', 'wrong', { triesLeft: 2 });
      Object.assign(c, { next: 'CREDIT_CHECK', aadhaar: { ...c.aadhaar, done: true, last4: '4821' } });
      return [200, { coApplicant: copy(c) }];
    case 'POST co-applicant/credit-check':
      Object.assign(c, { next: null, done: true, credit: { ...c.credit, done: true, score: 699, lenders: 1, outstanding: 21000, accepted: true } });
      return [200, { coApplicant: copy(c), reusedReport: false }];
    case 'GET pre-disbursement':
      return [200, papersOut(id)];
    case 'POST pre-disbursement/refresh':
      if (papers.agreement?.status === 'Pending') {
        papers.agreement = { ...papers.agreement, status: 'Signed', signedAt: '2026-12-20T13:12:42.702Z', signers: papers.agreement.signers.map((x: any) => ({ ...x, status: 'Signed', signedAt: '2026-12-20T13:12:42.702Z', signUrl: null })) };
        Object.assign(item('agreement'), { status: 'done', owner: 'customer' });
      }
      if (papers.mandate?.status === 'Initiated') {
        papers.mandate = { ...papers.mandate, status: 'Active', umrn: 'MOCKUMRN1' };
        Object.assign(item('mandate'), { status: 'done' });
      }
      return [200, papersOut(id)];
    case 'POST bank-accounts': {
      const failed = body.accountNumber.endsWith('2222');
      const result = {
        id: 1, last4: body.accountNumber.slice(-4), maskedNumber: `XXXXXX${body.accountNumber.slice(-4)}`, ifsc: body.ifsc, bankName: 'State Bank of India', accountType: body.accountType, holderNameEntered: body.accountHolderName,
        beneficiaryName: failed ? null : 'SUNITA DEVI', nameMatchScore: failed ? null : 100, status: failed ? 'Failed' : 'Verified', failureReason: failed ? 'ACCOUNT_CLOSED' : null, problem: failed ? 'this account is closed' : null,
      };
      if (!failed) papers.bankAccount = result;
      Object.assign(item('bank'), failed ? { status: 'failed', detail: 'this account is closed' } : { status: 'done', detail: 'State Bank of India' });
      return [200, { ...papersOut(id), result }];
    }
    case 'PUT repayment-mode':
      papers.repaymentMode = body.mode;
      papers.items = papers.items.filter((i: any) => i.key !== 'mandate');
      if (body.mode === 'AUTOPAY') papers.items.push({ key: 'mandate', label: 'Autopay approved', owner: 'officer', status: 'todo', detail: 'Send the link to the customer', action: 'MANDATE' });
      return [200, papersOut(id)];
    case 'POST agreement':
      papers.agreement = {
        id: 14, version: 1, status: 'Pending', createdAt: 'now', expiresAt: null, signedAt: null, problem: null, documentPath: '/loan-applications/593/loan-docs/agreement/file?agreementId=14', signedDocumentPath: null,
        signers: [{ name: 'Sunita Devi', role: 'Applicant', status: 'Pending', signedAt: null, mobileLast4: '9856', failureReason: null, signUrl: 'https://sign.test/1' }],
      };
      Object.assign(item('agreement'), { owner: 'customer', detail: '0 of 1 signed' });
      return [200, papersOut(id)];
    case 'POST agreement/resend':
    case 'POST mandate/resend':
      return err(429, 'RESEND_WAIT', 'the link was sent less than a minute ago');
    case 'POST mandate':
      if (!papers.bankAccount) return err(409, 'BANK_NOT_VERIFIED', 'add the bank account first');
      papers.mandate = { id: 21, type: body.mandateType, status: 'Initiated', umrn: null, maxAmount: 200, startDate: '2026-12-20', endDate: '2029-03-20', bankLast4: '3456', vpa: body.vpa ?? null, failureReason: null, lastLinkSentAt: 'now', authUrl: 'https://pay.test/1' };
      Object.assign(item('mandate'), { owner: 'customer', detail: 'The customer approves' });
      return [200, papersOut(id)];
    default:
      return err(404, 'NOT_FOUND', `No route ${route}`);
  }
};
