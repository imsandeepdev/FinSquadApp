/**
 * The fake server's part after credit's approval (40 to 75, Home 74), seeded from the backend's own sample answers (moneySamples.json).
 * Payments, pay-offs and deposits are stored by clientRef like the real server, so a test can lose an answer and send it again.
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
  loan: {
    ...copy(samples.loan), canPayOff: true, closedReason: null, interestWaived: 0, autopay: null, promise: null, promiseReasons: copy(samples.promiseReasons), promiseDays: 30,
    canRepeat: false, instalmentsPending: 0, pendingAmount: 0,
    canFollowUp: true, contact: { from: '00:00', to: '23:59', open: true }, followups: [] as any[], followupsTotal: 0, followupKinds: copy(samples.followupKinds),
  },
  home: { ...copy(samples.home), notifications: { unread: 2 } },
  /** 77: newest first. The first is of today (the fake clock), the others earlier. */
  notifications: [
    { id: 4124, at: new Date().toISOString(), kind: 'CREDIT', tone: 'warning', title: 'Sent back by credit', name: 'Rekha Yadav', detail: 'See what to fix', read: false, customerId: 1649, loanId: null, groupId: null, opens: 'APPLICATION' },
    { id: 3935, at: '2026-12-01T10:48:23.357Z', kind: 'PAYMENT', tone: 'danger', title: 'Autopay failed', name: 'Sunita Devi', detail: 'collect it in cash or UPI', read: false, customerId: 900794, loanId: 8, groupId: null, opens: 'LOAN' },
    { id: 3001, at: '2026-11-30T09:00:00.000Z', kind: 'CASH', tone: 'success', title: 'Deposit approved', name: null, detail: null, read: true, customerId: null, loanId: null, groupId: null, opens: 'CASH' },
  ] as any[],
  /** 75 of the repaid loan 3. */
  repeat: copy(samples.repeatLoan),
  followups: new Map<string, any>(),
  payoffQuote: { ...copy(samples.payoffQuote), loanId: 8, loanNo: 'LS0000000008', asOf: '2026-12-20', principal: 15000, interest: 43.08, total: 15043.08 },
  meetings: copy(samples.meetings),
  /** The center meeting of center 6, nobody marked yet and not closed. */
  meeting: (() => {
    const m = copy(samples.meeting);
    m.groups.forEach((g: any) => g.members.forEach((x: any) => { x.present = null; }));
    return { ...m, present: 0, absent: 0, startedAt: null, canClose: false, closing: null };
  })(),
  cash: copy(samples.cash),
  /** 87: the officer's own receipts. Nothing waits until a test says so. */
  receipts: {
    today: '2026-12-22', day: '2026-12-22', view: 'day', total: { count: 0, amount: 0, cash: 0, upi: 0 },
    waiting: { deposit: { count: 0, amount: 0 }, count: { count: 0, amount: 0 }, check: { count: 0, amount: 0 }, approve: { count: 0, amount: 0 } },
    items: [] as any[],
  },
  /** 88: the past meetings of center 6. */
  history: {
    centerId: 6, name: 'Walk 0550',
    items: [
      { date: '2026-12-15', present: 1, absent: 1, closed: true, collected: 243, groups: [{ id: 5, name: 'Durga DF', members: [{ customerId: 900782, name: 'Meena Kumari', role: 'Leader', present: true }, { customerId: 900784, name: 'Geeta Verma', role: 'Member', present: false }] }] },
      { date: '2026-12-08', present: 2, absent: 0, closed: false, collected: null, groups: [{ id: 5, name: 'Durga DF', members: [{ customerId: 900782, name: 'Meena Kumari', role: 'Leader', present: true }, { customerId: 900784, name: 'Geeta Verma', role: 'Member', present: true }] }] },
    ],
  },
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

const notesNeeded = () => ((state.loan as any).noteCount ?? 'REQUIRED') === 'REQUIRED';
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
  if (loan.autopay?.status === 'SENT') return err(409, 'AUTOPAY_IN_PROGRESS', `an Autopay of ₹${loan.autopay.amount} is at the bank; wait for its result`);
  if (body.amount < loan.dueNow && !body.promise) return err(400, 'PROMISE_REQUIRED', `₹${loan.dueNow - body.amount} stays due: ask why, and which day the customer pays it`);
  // 28 Dec 2026: notes are checked by the loan's noteCount (missing = REQUIRED); when sent they must always add up.
  if (body.mode === 'CASH' && (notesNeeded() || body.denominations) && total(body.denominations ?? {}) !== body.amount) {
    const text = `The notes make ₹${total(body.denominations ?? {})}, not ₹${body.amount}`;
    return err(400, 'VALIDATION', text, { fields: { denominations: text } });
  }
  if (body.amount > loan.most) return err(409, 'AMOUNT_TOO_HIGH', `At most ₹${loan.most} now`, { fields: { amount: `At most ₹${loan.most} now` }, most: loan.most });
  const receipt = {
    id: 203 + state.payments.size, receiptNo: `RCT-0000020${3 + state.payments.size}`, amount: body.amount, mode: body.mode, reference: body.reference ?? null, paidBy: body.paidBy,
    principal: 226.06, interest: 137.94, collectedAt: '2026-12-20T13:17:00.479Z', collectedBy: { id: 19, name: 'Pinky Sharma' }, status: 'Posted', reversedAt: null, reversalReason: null,
    promise: null as any,
    // Received, not paid: the branch approves it first (23 Dec 2026).
    approval: { status: 'PENDING', checkedBy: null, checkedAt: null, approvedBy: null, approvedAt: null },
    covers: [{ no: 2, date: '2026-12-20', amount: body.amount, advance: false }],
  };
  loan.pendingAmount = (loan.pendingAmount ?? 0) + body.amount;
  // 27 Dec 2026: while a payment waits for the branch nothing in advance; all that was due is in, so nothing can be collected now.
  loan.waitsForBranch = loan.pendingAmount;
  if (body.amount >= loan.dueNow) Object.assign(loan, { canCollect: false, most: 0, collectFrom: loan.next?.date ?? null });
  loan.instalmentsPending = (loan.instalmentsPending ?? 0) + 1;
  if (body.promise) {
    const label = state.loan.promiseReasons.find((r: any) => r.value === body.promise.reason)?.label ?? body.promise.reason;
    const promise = { date: body.promise.date, amount: body.promise.amount ?? loan.dueNow - body.amount, reason: label };
    receipt.promise = promise;
    state.payments.set(body.clientRef, receipt);
    Object.assign(loan, { paid: body.amount, dueNow: loan.dueNow - body.amount, most: loan.most - body.amount, promise: { ...promise, status: 'OPEN' }, receipts: [receipt] });
    return [201, { receipt, repeated: false, loan: copy(loan) }];
  }
  state.payments.set(body.clientRef, receipt);
  Object.assign(loan, { status: 'ACTIVE', instalmentsPaid: 1, paid: 364, overdue: 0, missed: 0, daysLate: 0, dueToday: 0, dueNow: 0, most: 182, leftToPay: 18554.84, next: { no: 3, date: '2026-12-27', amount: 182 }, receipts: [receipt] });
  return [201, { receipt, repeated: false, loan: copy(loan) }];
};

/** 68: exactly today's total, or PAYOFF_AMOUNT_CHANGED with the new quote. */
const payoff = (body: any): Reply => {
  const { loan, payoffQuote: q } = state;
  const before = state.payments.get(body.clientRef);
  if (before) return [200, { receipt: before, repeated: true, loan: copy(loan) }];
  if (loan.status === 'CLOSED') return err(409, 'LOAN_NOT_COLLECTABLE', 'this loan is closed');
  if (body.amount !== q.total) {
    const text = `The loan closes with exactly ₹${q.total} today`;
    return err(409, 'PAYOFF_AMOUNT_CHANGED', text, { fields: { amount: text }, quote: copy(q) });
  }
  if (body.mode === 'CASH' && (notesNeeded() || body.denominations) && total(body.denominations ?? {}) !== body.amount) return err(400, 'VALIDATION', 'The notes do not make the amount', { fields: { denominations: 'The notes do not make the amount' } });
  const receipt = {
    id: 261, receiptNo: 'RCT-00000261', amount: body.amount, mode: body.mode, reference: body.reference ?? null, paidBy: body.paidBy, principal: q.principal, interest: q.interest,
    collectedAt: '2026-12-20T08:32:46.257Z', collectedBy: { id: 19, name: 'Pinky Sharma' }, status: 'Posted', reversedAt: null, reversalReason: null,
  };
  state.payments.set(body.clientRef, receipt);
  Object.assign(loan, {
    status: 'CLOSED', closedReason: 'PAID_OFF', closedAt: '2026-12-20T08:32:46.342Z', interestWaived: q.interestWaived, canCollect: false, canPayOff: false, blocked: 'this loan is closed',
    dueNow: 0, most: 0, overdue: 0, leftToPay: 0, outstanding: 0, next: null, receipts: [receipt, ...loan.receipts],
  });
  return [201, { receipt, repeated: false, loan: copy(loan) }];
};

/** 73: kept by clientRef; NOTHING_DUE once paid; SPOKE / MET need a note or a promise. */
const followup = (body: any): Reply => {
  const { loan } = state;
  const before = state.followups.get(body.clientRef);
  if (before) return before.outcome === body.outcome ? [200, { followup: before, repeated: true, loan: copy(loan) }] : err(409, 'CLIENT_REF_USED', 'this clientRef was used for another follow-up');
  if (loan.dueNow <= 0) return err(409, 'NOTHING_DUE', 'nothing is due on this loan: no follow-up is needed');
  const kind = loan.followupKinds.find((k: any) => k.value === body.kind);
  const outcome = kind?.outcomes.find((o: any) => o.value === body.outcome);
  if (!outcome) return err(400, 'VALIDATION', 'Choose what happened', { fields: { outcome: 'Choose what happened' } });
  if (outcome.reached && !body.note && !body.promise) return err(400, 'VALIDATION', 'Write what the customer said, or add a promise', { fields: { note: 'Write what the customer said, or add a promise' } });
  const reason = body.promise && state.loan.promiseReasons.find((r: any) => r.value === body.promise.reason)?.label;
  const f = {
    id: 180082 + state.followups.size, kind: body.kind, outcome: body.outcome, label: `${kind.label} · ${outcome.label}`, note: body.note ?? null, due: loan.dueNow,
    at: '2026-12-23T10:48:45.822Z', by: { id: 19, name: 'Pinky Sharma' }, promise: body.promise ? { date: body.promise.date, amount: body.promise.amount ?? loan.dueNow, reason } : null,
  };
  state.followups.set(body.clientRef, f);
  loan.followups = [f, ...loan.followups];
  loan.followupsTotal += 1;
  if (f.promise) loan.promise = { ...f.promise, status: 'OPEN' };
  return [201, { followup: f, repeated: false, loan: copy(loan) }];
};

const people = (m: any) => {
  const rows = m.groups.flatMap((g: any) => g.members);
  const byPerson = new Map(rows.map((r: any) => [r.customerId, r.present]));
  return [...byPerson.values()];
};

/** 71 and 72 on the one fake meeting. */
const meetingCall = (method: string, rest: string | undefined, body: any): Reply => {
  const m = state.meeting;
  if (!rest) return [200, copy(m)];
  if (rest === '/attendance') {
    if (m.closing) return err(409, 'MEETING_CLOSED', 'this meeting is closed: the attendance cannot change');
    body.members.forEach((x: any) => m.groups.forEach((g: any) => g.members.forEach((r: any) => { if (r.customerId === x.customerId) r.present = x.present; })));
    const marks = people(m);
    Object.assign(m, {
      startedAt: m.startedAt ?? '2026-12-22T04:32:00.000Z', present: marks.filter(p => p === true).length, absent: marks.filter(p => p === false).length, canClose: marks.every(p => p !== null),
    });
    state.meetings.today[0].status = 'STARTED';
    return [200, copy(m)];
  }
  const counted = total(body.denominations ?? {});
  if (m.closing) return m.closing.cashCounted === counted ? [200, { ...copy(m), repeated: true }] : err(409, 'MEETING_CLOSED', 'this meeting is already closed');
  if (people(m).some(p => p === null)) return err(409, 'ATTENDANCE_MISSING', 'mark who came first');
  if (counted !== m.cashToCount && !body.reason) {
    const text = `You counted ₹${counted}, your cash receipts make ₹${m.cashToCount}: count again, or say why (5 to 200 characters)`;
    return err(409, 'CASH_TALLY_MISMATCH', text, { fields: { reason: text }, cashReceipts: m.cashToCount });
  }
  Object.assign(m, {
    canMark: false, canClose: false,
    closing: { closedAt: '2026-12-22T16:15:26.268Z', closedBy: { id: 19, name: 'Pinky Sharma' }, cashReceipts: m.cashToCount, cashCounted: counted, reason: body.reason ?? null, denominations: body.denominations, late: { count: 0, amount: 0 } },
  });
  state.meetings.today[0].status = 'CLOSED';
  return [200, { ...copy(m), repeated: false }];
};

const deposit = (form: Record<string, any>): Reply => {
  const { cash } = state;
  const saved = state.deposits.get(form.clientRef);
  if (saved) return [200, { deposit: saved, repeated: true, cash: copy(cash) }];
  // 28 Dec 2026: `amount` when notes are not counted (noteCount HIDDEN or OPTIONAL), else the sum of the notes.
  const denominations = form.denominations ? JSON.parse(form.denominations) : {};
  const amount = form.denominations ? total(denominations) : Number(form.amount);
  if (!(amount > 0)) return err(400, 'VALIDATION', 'Enter the amount', { fields: { amount: 'Enter the amount' } });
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

/** The answer of a path of 40 to 72, 'lost' when the connection breaks after the save, or null when it is another API's path. */
export const handleMoney = (method: string, path: string, query: URLSearchParams, body: any): Reply | 'lost' | null => {
  const route = `${method} ${path}`;
  const lost = (r: Reply) => {
    if (!state.loseAnswer) return r;
    state.loseAnswer = false;
    return 'lost' as const;
  };
  if (route === 'GET /mobile/home') return [200, copy(state.home)];
  if (route === 'GET /mobile/notifications') return [200, { unread: state.notifications.filter(n => !n.read).length, days: 30, items: copy(state.notifications) }];
  if (route === 'POST /mobile/notifications/read') {
    if (!Number.isInteger(body?.upTo) || body.upTo < 1) return [400, { error: 'upTo must be the id of a notification', code: 'VALIDATION' }];
    state.notifications.forEach(n => { if (n.id <= body.upTo) n.read = true; });
    state.home.notifications = { unread: state.notifications.filter(n => !n.read).length };
    return [200, { upTo: body.upTo }];
  }
  if (route === 'GET /mobile/payouts') return [200, copy(query.get('status') === 'completed' ? samples.payoutsDone : samples.payouts)];
  if (route === 'GET /mobile/collections') return [200, copy(samples.collections)];
  if (route === 'GET /mobile/cash') return [200, copy(state.cash)];
  if (route === 'POST /mobile/deposits') return lost(deposit(body));
  if (route === 'GET /mobile/meetings') return [200, copy(state.meetings)];
  if (route === 'GET /mobile/receipts') {
    const day = query.get('day') ?? state.receipts.today;
    if (day > state.receipts.today) return err(400, 'VALIDATION', 'This day is still to come');
    return [200, { ...copy(state.receipts), day, view: query.get('view') === 'waiting' ? 'waiting' : 'day' }];
  }
  const past = /^\/mobile\/meetings\/(\d+)\/history$/.exec(path);
  if (past) return Number(past[1]) === state.history.centerId ? [200, copy(state.history)] : err(404, 'CENTER_NOT_FOUND', 'Center not found');
  const meet = /^\/mobile\/meetings\/(\d+)(\/attendance|\/close)?$/.exec(path);
  if (meet) return Number(meet[1]) === state.meeting.centerId ? meetingCall(method, meet[2], body) : err(404, 'CENTER_NOT_FOUND', 'Center not found');

  let m = /^\/mobile\/loans\/(\d+)\/repeat$/.exec(path);
  if (m) {
    // 76 answers the customer file: the customer part of the fake (fakeApi) does it.
    if (method === 'POST') return null;
    return Number(m[1]) === state.repeat.loanId ? [200, copy(state.repeat)] : err(404, 'LOAN_ACCOUNT_NOT_FOUND', 'Loan not found');
  }
  m = /^\/mobile\/loans\/(\d+)(\/.*)?$/.exec(path);
  if (m) {
    if (Number(m[1]) !== state.loan.loanId) return err(404, 'LOAN_ACCOUNT_NOT_FOUND', 'Loan not found');
    if (route.endsWith('/payments')) return lost(pay(body));
    if (route.endsWith('/followups')) return lost(followup(body));
    if (m[2] === '/payoff') {
      if (method === 'POST') return lost(payoff(body));
      return state.loan.status === 'CLOSED' ? err(409, 'LOAN_NOT_COLLECTABLE', 'this loan is closed') : [200, copy(state.payoffQuote)];
    }
    if (m[2]) return [200, '<!doctype html><p>page</p>'];
    return [200, copy(state.loan)];
  }

  m = /^\/mobile\/centers\/(\d+)\/declaration$/.exec(path);
  if (m) {
    const d = state.declaration;
    d.center.id = Number(m[1]);
    if (method === 'GET') return [200, copy(d)];
    // 28 Dec 2026: no leader; of the members ticked present, the first one in the list signs.
    const signer = d.members.find((x: any) => body.membersPresent.includes(x.customerId));
    if (!signer) return err(400, 'VALIDATION', 'Tick who is present', { fields: { membersPresent: 'Tick who is present' } });
    Object.assign(d, { needed: false, last: { signedAt: '2026-12-20T13:16:59.246Z', signedBy: signer.name, membersPresent: body.membersPresent.length, memberCount: d.members.length } });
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
