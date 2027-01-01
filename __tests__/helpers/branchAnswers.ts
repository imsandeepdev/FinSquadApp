// Answers of the branch APIs (94 to 153) for the tests, in the shapes of BRANCH_APP_API.md (30 Dec 2026). A save answers but changes nothing here.
import { ApiRequestConfig } from '../../src/reduxSaga/TypeRequest/common/apiTypes';
import {
  Activity, Approvals, BranchAutopay, BranchBusiness, BranchCash, BranchCollections, BranchDeposit, BranchFiles, BranchHome, BranchLoan, BranchPayout, BranchPayouts,
  BranchTeam, CollectionMembers, CollectionWeek, FileStep, LeadFile, LeadLists, Leads, Menu, MenuItem, MoneySum, Phones, Product, StaffKyc, Task, TeamMember,
} from '../../src/reduxSaga/TypeRequest/branch';
import { Group } from '../../src/reduxSaga/TypeRequest/group/groupTypes';

const HOUR = 3600000;
const ago = (hours: number) => new Date(Date.now() - hours * HOUR).toISOString();
const inDays = (days: number, h = 10) => {
  const d = new Date(Date.now() + days * 24 * HOUR);
  d.setHours(h, 0, 0, 0);
  return d.toISOString();
};
const day = (days = 0) => inDays(days).slice(0, 10);

// ---------------------------------------------------------------- people ----
export interface SampleStaff {
  id: number;
  code: string;
  name: string;
  role: string;
  mobile: string;
  about: string;
  permissions: string[];
  tabs: string[];
  menu: string[];
}
const staff = (id: number, code: string, name: string, role: string, mobile: string, about: string, permissions: string, tabs: string, menu: string): SampleStaff => ({
  id, code, name, role, mobile, about, permissions: permissions.split(' '), tabs: tabs.split(' '), menu: menu.split(' '),
});
/** The staff of the sample branch, with the bottom bar and menu the document lists for each role today. */
export const SAMPLE_STAFF: SampleStaff[] = [
  staff(6, 'EMP0006', 'Rajesh Tiwari', 'Branch Manager', '9810000005', 'Approvals, money and the whole branch',
    'users:read users:edit leads:read leads:write leads:edit kyc:read kyc:edit applications:read applications:write applications:edit sanctions:read sanctions:write disbursement:read disbursement:edit collections:read products:read deposits:edit collectionApprovals:edit agentDevices:edit',
    'approvals collections customers', 'approvals branchPayouts leads collections branchCash overdue customers files centers products business team phones'),
  staff(8, 'EMP0008', 'Amit Joshi', 'Credit Manager', '9810000008', 'Loan approval, documents, group test',
    'kyc:read kyc:edit applications:read applications:edit sanctions:read sanctions:write leads:read products:read',
    'approvals customers files', 'approvals customers files centers payouts products business'),
  staff(10, 'EMP0010', 'Manoj Pandey', 'Operations Executive', '9810000010', 'Payouts, deposits, Autopay',
    'applications:read disbursement:read disbursement:write leads:read collections:read collections:edit deposits:edit',
    'approvals branchPayouts collections', 'approvals branchPayouts collections branchCash autopayToday overdue customers files centers'),
  staff(11, 'EMP0011', 'Deepak Yadav', 'Collections Executive', '9810000011', 'Checks collections and cash, follows up overdue',
    'collections:read collections:write collections:edit leads:read deposits:edit',
    'approvals collections customers', 'approvals collections branchCash autopayToday overdue customers'),
  staff(12, 'EMP0012', 'Ritu Agarwal', 'Compliance Officer', '9810000014', 'KYC documents and the audit log',
    'kyc:read kyc:edit applications:read audit:read',
    'approvals files centers', 'approvals files centers payouts audit'),
  staff(13, 'EMP0013', 'Suresh Chandra', 'Relationship Manager', '9810000012', 'Leads and the agents of the team',
    'leads:read leads:write leads:edit applications:read applications:write kyc:read products:read',
    'leads customers files', 'leads customers files centers payouts products business team'),
  staff(15, 'EMP0015', 'Sanjay Kumar', 'Telecaller', '9810000015', 'Calls the leads', 'leads:read leads:write products:read', 'leads customers', 'leads customers products'),
];
export const sampleStaff = (code: string) => SAMPLE_STAFF.find(s => s.code === code.trim().toUpperCase()) ?? null;

/** The login answer's `user` for a sample person (API 1). */
export const sampleUser = (s: SampleStaff) => ({
  id: s.id, name: s.name, email: `${s.name.toLowerCase().replace(' ', '.')}@loansetu.in`, employeeCode: s.code, empCode: s.code, role: s.role,
  branchId: 1, branchName: 'Lucknow Branch', branch: 'Lucknow Branch', branchCode: 'LKO01', mobile: s.mobile, product: null, products: [], permissions: s.permissions,
  reportsTo: s.id === 6 ? { name: 'Vikram Singh', role: 'Area Manager', mobile: '9810000003', email: 'vikram.singh@loansetu.in' } : { name: 'Rajesh Tiwari', role: 'Branch Manager', mobile: '9810000005', email: 'rajesh.tiwari@loansetu.in' },
  branchManager: { name: 'Rajesh Tiwari', role: 'Branch Manager', mobile: '9810000005', email: 'rajesh.tiwari@loansetu.in' },
});

// ------------------------------------------------------------- 94: menu ----
const FEATURES: Record<string, [string, string, string, string, string]> = {
  approvals: ['Approvals', 'Approvals', 'Pending with you', 'stamp', 'My work'],
  branchPayouts: ['Payouts', 'Payouts', 'Approved loans until paid', 'banknote', 'My work'],
  leads: ['Business leads', 'Leads', 'People who want a loan', 'target', 'My work'],
  collections: ['Collections', 'Collections', 'By center, group and agent', 'wallet', 'Money'],
  branchCash: ['Cash and deposits', 'Cash', 'Cash in hand, to verify, verified', 'receipt', 'Money'],
  autopayToday: ['Autopay', 'Autopay', 'Send debits, see results', 'repeat', 'Money'],
  overdue: ['Overdue', 'Overdue', 'Calls, visits and promises', 'alert', 'Money'],
  customers: ['Customers', 'Customers', 'KYC, loans and where they stand', 'users', 'Customers & loans'],
  files: ['KYC and loan files', 'Files', 'Pending at each step', 'folder', 'Customers & loans'],
  centers: ['Centers & groups', 'Centers', 'Villages, meetings and members', 'mapPin', 'Customers & loans'],
  payouts: ['Disbursement status', 'Payouts', 'Where each payout stands', 'banknote', 'Customers & loans'],
  products: ['Loan products', 'Products', 'Rates, limits and tenures', 'briefcase', 'Customers & loans'],
  business: ['Business', 'Business', 'This month by agent and scheme', 'bars', 'Branch'],
  team: ['Team', 'Team', 'Agents and staff', 'users', 'Branch'],
  phones: ['App phones', 'Phones', 'Approve, remove, stop a login', 'smartphone', 'Branch'],
  audit: ['Audit log', 'Audit', 'Who did what, and when', 'activity', 'Branch'],
};
const WAITING: Record<string, number> = { approvals: 6, leads: 2, branchCash: 1, files: 19, phones: 1 };
const menuOf = (s: SampleStaff): Menu => {
  const items = s.menu.map((key): MenuItem & { group: string } => {
    const [label, short, about, icon, group] = FEATURES[key];
    return { key, label, short, about, icon, waiting: WAITING[key] ?? null, group };
  });
  return {
    home: 'BRANCH',
    tabs: s.tabs,
    groups: [...new Set(items.map(i => i.group))].map(name => ({ name, items: items.filter(i => i.group === name).map(({ group: _, ...item }) => item) })),
    buttons: [],
    permissions: s.permissions,
  };
};

// ------------------------------------------------------ 100, 101: Home ----
const task = (type: string, id: number, title: string, amount: number | null, place: string | null, by: string | null, hours: number, more: Partial<Task> = {}): Task => ({
  type, id, title, amount, count: null, place, by, at: ago(hours), note: null, ready: true, late: hours > 48, ...more,
});
const TASKS: (Task & { need: string })[] = [
  { ...task('LOAN', 8, 'Rekha Yadav', 20000, 'Durga Mahila, Kothi', 'Pinky Sharma', 76, { note: { code: 'DOCUMENTS', count: 2 }, customerId: 11 }), need: 'sanctions:write' },
  { ...task('LOAN', 47, 'Chanda Kumari', 20000, 'Laxmi Mahila, Kothi', 'Pinky Sharma', 30, { customerId: 44 }), need: 'sanctions:write' },
  { ...task('DOCUMENTS', 8, 'Rekha Yadav', null, 'Durga Mahila, Kothi', 'Pinky Sharma', 76, { note: { code: 'DOCUMENTS', count: 2 }, customerId: 11 }), need: 'kyc:edit' },
  { ...task('GRT', 16, 'Radha Mahila', null, 'Banthra', 'Pinky Sharma', 26, { count: 4, note: { code: 'REQUESTED', day: inDays(1, 11) } }), need: 'sanctions:write' },
  { ...task('PREPARE', 132, 'Sunita Devi', 15000, 'Durga Mahila, Kothi', 'Pinky Sharma', 8), need: 'disbursement:write' },
  { ...task('PAYOUT', 128, 'Savita Devi', 14823, null, 'Manoj Pandey', 2, { payoutId: 56, customerId: 229 }), need: 'disbursement:edit' },
  { ...task('CHECK', 7, 'Laxmi Mahila', 2450, 'Kothi', 'Pinky Sharma', 3), need: 'collections:edit' },
  { ...task('APPROVE', 13, 'Shakti Mahila', 433, 'Kothi', 'Deepak Yadav', 1), need: 'collectionApprovals:edit' },
  { ...task('DEPOSIT', 169, 'Pinky Sharma', 1133, null, null, 5, { note: { code: 'CASHIER' } }), need: 'deposits:edit' },
  { ...task('AUTOPAY', 0, '2 customers', 825, 'Installments due today', null, 4), need: 'collections:edit' },
  { ...task('PHONE', 3, 'Rohit Verma', null, 'Redmi 13C', null, 2), need: 'agentDevices:edit' },
  { ...task('STAFF_KYC', 24, 'Aman Gupta', null, 'Loan Agent', 'HR', 29), need: 'users:edit' },
];
const tasksOf = (s: SampleStaff) => TASKS
  .filter(t => s.permissions.includes(t.need) && !(t.type === 'DOCUMENTS' && s.permissions.includes('sanctions:write')) && !(t.type === 'PAYOUT' && s.permissions.includes('disbursement:write')))
  .map(({ need: _, ...t }) => t)
  .sort((a, b) => Number(b.late) - Number(a.late) || a.at.localeCompare(b.at));

const sums = (due: number, received: number, missed: number, loans: number, paid: number, absent: number, overdue: number, overdueCount: number): MoneySum => ({
  due, received, missed, left: due - received - missed, loans, paid, absent, missedCount: absent, overdue, overdueCount,
});
const PINKY = { id: 19, name: 'Pinky Sharma' };
const ROHIT = { id: 31, name: 'Rohit Verma' };
const COLLECTIONS: BranchCollections = {
  today: day(),
  summary: {
    ...sums(60282, 19764, 3544, 32, 11, 2, 41644, 8), cash: 16084, upi: 1840, autopay: 1840,
    bands: [{ from: 1, to: 30, customers: 4, amount: 6542 }, { from: 31, to: 60, customers: 2, amount: 11990 }, { from: 61, to: 90, customers: 1, amount: 8170 }, { from: 91, to: null, customers: 1, amount: 14942 }],
    promises: { today: 1, broken: 2 },
  },
  centers: [
    { id: 7, name: 'Kothi', time: '10:30', meeting: 'STARTED', agent: PINKY, ...sums(20240, 7360, 0, 11, 4, 1, 1840, 1) },
    { id: 9, name: 'Gosainganj', time: '13:00', meeting: 'SCHEDULED', agent: ROHIT, ...sums(14706, 0, 0, 9, 0, 0, 16340, 3) },
    { id: 5, name: 'Rampur', time: '09:00', meeting: 'CLOSED', agent: PINKY, ...sums(15948, 12404, 3544, 9, 7, 2, 10632, 2) },
  ],
  groups: [
    { id: 7, name: 'Laxmi Mahila', center: { id: 7, name: 'Kothi' }, agent: PINKY, ...sums(11040, 3680, 0, 6, 2, 1, 1840, 1) },
    { id: 6, name: 'Durga Mahila', center: { id: 7, name: 'Kothi' }, agent: PINKY, ...sums(9200, 3680, 0, 5, 2, 0, 0, 0) },
    { id: 13, name: 'Saraswati Mahila', center: { id: 5, name: 'Rampur' }, agent: PINKY, ...sums(15948, 12404, 3544, 9, 7, 2, 10632, 2) },
    { id: 9, name: 'Ganga Mahila', center: { id: 9, name: 'Gosainganj' }, agent: ROHIT, ...sums(14706, 0, 0, 9, 0, 0, 16340, 3) },
  ],
  agents: [
    { id: 19, name: 'Pinky Sharma', meetings: 2, meetingsClosed: 1, ...sums(36188, 19764, 3544, 20, 11, 2, 12472, 3) },
    { id: 31, name: 'Rohit Verma', meetings: 1, meetingsClosed: 0, ...sums(14706, 0, 0, 9, 0, 0, 16340, 3) },
  ],
};
const STEPS: FileStep[] = [
  { step: 'KYC', owner: 'AGENT', count: 11, old: 4, pending: [{ text: 'Consent OTP next', count: 4 }, { text: 'Aadhaar KYC next', count: 3 }, { text: 'KYC documents next', count: 2 }, { text: 'Live photo next', count: 2 }] },
  { step: 'INCOME', owner: 'AGENT', count: 3, old: 1, pending: [{ text: 'Household Income next', count: 3 }] },
  { step: 'LOAN_FORM', owner: 'AGENT', count: 2, old: 0, pending: [{ text: 'Loan application next', count: 2 }] },
  { step: 'GROUP', owner: 'AGENT', count: 3, old: 0, pending: [{ text: 'Choose the village center', count: 2 }, { text: 'Group forming', count: 1 }] },
  { step: 'CONFIRMATION', owner: 'AGENT', count: 1, old: 0, pending: [{ text: 'Loan confirmation next', count: 1 }] },
  { step: 'GRT', owner: 'BRANCH', count: 4, old: 0, pending: [{ text: 'Waiting for the Branch Manager (GRT)', count: 4 }] },
  { step: 'CREDIT', owner: 'BRANCH', count: 2, old: 1, pending: [{ text: 'With credit team', count: 2 }] },
  { step: 'PAPERS', owner: 'AGENT', count: 2, old: 0, pending: [{ text: 'Loan papers before payout', count: 2 }] },
  { step: 'PAYOUT', owner: 'BRANCH', count: 1, old: 0, pending: [] },
];
const MONTH = {
  month: { paidOut: 540000, loans: 18, customers: 31, sentToCredit: 24, approved: 19, rejected: 3 },
  lastMonth: { paidOut: 482000, loans: 16, customers: 27, sentToCredit: 22, approved: 17, rejected: 4 },
  running: { loans: 214, outstanding: 3820000 },
};
const LISTS: LeadLists = {
  sources: ['Walk-in', 'Referral', 'Campaign', 'DSA/Partner', 'Website', 'Existing customer'],
  purposes: ['Goat rearing', 'Dairy', 'Vegetable shop', 'Kirana shop', 'Tailoring', 'Farming', 'Other'],
  outcomes: { CALL: ['Interested', 'Call back', 'Not reachable', 'Switched off', 'Busy', 'Not interested', 'Wrong number'], VISIT: ['Interested', 'Call back', 'Not reachable', 'Not interested'] },
  reasons: ['No need now', 'Has another loan', 'Rate is high', 'Family said no', 'Outside our area', 'Wrong number'],
  amount: { min: 1000, max: 1000000 },
};
const lead = (id: number, name: string, village: string, amount: number, purpose: string, source: string, toldBy: string | null, stage: string, next: number | null, more: object = {}) => ({
  id, name, mobile: `97210${String(id * 3184).padStart(5, '0')}`, village, amount, purpose, source, toldBy, stage, reason: null,
  nextCallAt: next == null ? null : inDays(next, 11), when: next == null ? null : next < 0 ? 'MISSED' : next === 0 ? 'TODAY' : 'COMING',
  addedAt: ago(24 * (id % 9 + 1)), addedBy: { id: 15, name: 'Sanjay Kumar' }, agent: null, customerId: null, mine: true, ...more,
});
const LEADS: Leads = {
  items: [
    lead(71, 'Sarita Yadav', 'Rampur', 30000, 'Goat rearing', 'Referral', 'Kamla Devi', 'INTERESTED', 0),
    lead(72, 'Guddi Kumari', 'Kothi', 20000, 'Tailoring', 'Referral', 'Sunita Devi', 'INTERESTED', -1),
    lead(73, 'Malti Pal', 'Gosainganj', 40000, 'Dairy', 'Campaign', null, 'TALKED', 0),
    lead(74, 'Suneeta Rawat', 'Kothi', 30000, 'Kirana shop', 'Referral', 'Geeta Verma', 'NEW', 1),
    lead(75, 'Kavita Yadav', 'Kothi', 30000, 'Dairy', 'Referral', 'Asha Devi', 'GIVEN', null, { agent: PINKY }),
    lead(76, 'Asha Pal', 'Kothi', 25000, 'Goat rearing', 'Walk-in', null, 'CUSTOMER', null, { agent: PINKY, customerId: 240 }),
    lead(77, 'Pinki Verma', 'Nagram', 20000, 'Other', 'Campaign', null, 'CLOSED', null, { reason: 'Has another loan' }),
  ],
  lists: LISTS,
  stages: [{ stage: 'NEW', count: 1 }, { stage: 'TALKED', count: 1 }, { stage: 'INTERESTED', count: 2 }, { stage: 'GIVEN', count: 1 }, { stage: 'CUSTOMER', count: 1 }, { stage: 'CLOSED', count: 1 }],
  summary: { open: 4, openAmount: 120000, dueToday: 2, missed: 1, customers: 1 },
};
const AGENTS = [
  { id: 19, name: 'Pinky Sharma', code: 'EMP0019', role: 'Field Officer', mobile: '9839010019', branch: 'Lucknow Branch', sells: true, blocked: false, pendingFiles: 13, oldFiles: 3, month: { paidOut: 240000, loans: 8, customers: 14 } },
  { id: 31, name: 'Rohit Verma', code: 'EMP0031', role: 'Field Officer', mobile: '9839010031', branch: 'Lucknow Branch', sells: true, blocked: false, pendingFiles: 9, oldFiles: 2, month: { paidOut: 170000, loans: 6, customers: 9 } },
];
const homeOf = (s: SampleStaff): BranchHome => {
  const can = (right: string) => s.permissions.includes(right);
  const tasks = tasksOf(s);
  const money = can('collections:read');
  const calls = can('leads:write') && !can('sanctions:write');
  return {
    today: day(), updatedAt: new Date().toISOString(), missing: [], unread: 4,
    tasks: calls ? null : { total: tasks.length, late: tasks.filter(t => t.late).length, items: tasks },
    attention: [
      ...(money ? [{ code: 'CASH_OLD', amount: 758, name: 'Rohit Verma', personId: 31, mobile: '9839010031' }, { code: 'MISSED', count: 2, amount: 3544 }, { code: 'PROMISES', count: 2 }] : []),
      ...(can('applications:read') ? [{ code: 'KYC', count: 11, old: 4, text: 'Consent OTP next' }, { code: 'FILES_OLD', count: 2, step: 'CREDIT' }] : []),
      ...(can('disbursement:edit') ? [{ code: 'PAYOUT_OTHER', name: 'Sarita Maurya', applicationId: 128 }] : []),
    ],
    money: money ? COLLECTIONS : null,
    closing: money && can('deposits:edit') ? {
      meetings: { done: 1, of: 3, open: ['Kothi', 'Gosainganj'] }, cash: { done: 1, of: 2, holders: [{ id: 31, name: 'Rohit Verma', amount: 758 }] },
      deposits: { done: 1, of: 2, amount: 1133 }, approvals: { done: 0, of: 2 },
    } : null,
    files: can('audit:read') ? { total: 29, steps: STEPS } : null,
    month: can('applications:edit') || can('applications:write') ? MONTH : null,
    leads: calls ? { ...LEADS.summary, items: LEADS.items.filter(l => l.when === 'TODAY' || l.when === 'MISSED'), stages: LEADS.stages } : null,
    agents: can('applications:write') && !can('users:read') ? AGENTS : null,
  };
};
const activity = (id: number, hours: number, kind: string, tone: Activity['tone'], title: string, detail: string | null, about: string, by: string, read = true): Activity => ({
  id, at: ago(hours), kind, tone, title, detail, about, by, customerId: null, read,
});
const NEWS: Activity[] = [
  activity(7622, 0.2, 'LEAD', 'info', 'Lead given to an agent', null, 'Kavita Yadav', 'Rajesh Tiwari'),
  activity(7620, 0.4, 'MONEY', 'success', 'Payment approved by the branch', '₹433 · RCT-00000420', 'Chanda Kumari', 'Rajesh Tiwari'),
  activity(7614, 0.6, 'PAYOUT', 'info', 'Disbursal requested', '₹14,823', 'Sunita Devi', 'Manoj Pandey', false),
  activity(7613, 1, 'GROUP', 'success', 'GRT passed', null, 'Durga Mahila', 'Rajesh Tiwari'),
  activity(7600, 2, 'CASH', 'success', 'Cash deposit verified', '₹1,133 · DEP-00000169', 'Pinky Sharma', 'Deepak Yadav', false),
  activity(7590, 5, 'PHONE', 'warning', 'Login stopped', null, 'Amit Joshi', 'Rajesh Tiwari'),
  activity(7581, 26, 'PHONE', 'info', 'New phone registered', 'Phone of EMP0015', 'Sanjay Kumar', 'Sanjay Kumar', false),
];
const approvalsOf = (s: SampleStaff): Approvals => ({ items: tasksOf(s), failed: [], done: NEWS.filter(n => n.by === s.name).slice(0, 4) });

// ------------------------------------------------------------ one loan ----
const document = (type: string, name: string, status: 'uploaded' | 'accepted', documentId: number, note: string | null = null) => ({ type, name, note, required: true, status, documentId, reason: null });
const loanOf = (id: number, s: SampleStaff): BranchLoan => {
  const reviewed = id !== 8;
  const waiting = reviewed ? [] : ['Bank Passbook', 'House Photo (geo-tagged)'];
  const decides = s.permissions.includes('sanctions:write');
  return {
    application: { id, applicationNo: `APP-26-${String(id).padStart(5, '0')}`, status: 'Submitted', submittedAt: ago(30), branch: 'Lucknow Branch' },
    customer: { id: 231, name: reviewed ? 'Chanda Kumari' : 'Rekha Yadav', customerNo: 'CUS-000231' },
    asked: { amount: 20000, tenureMonths: 24, frequency: 'WEEKLY', instalment: 243, product: 'Agri / Kisan', loanCycle: 1 },
    officer: PINKY,
    purpose: 'Seeds & fertiliser',
    income: { income: 21500, expenses: 6500, otherInstalments: 1250, thisLoan: 1053 },
    bureau: { enquiries90d: 2, score: 742, activeLenders: 1, outstanding: 14000, overdue: 0, pulledAt: ago(48) },
    center: { name: 'Kothi', code: 'BAN-C07' },
    group: { id: 24, name: 'Durga Mahila', code: 'BAN-C07-G01', memberCount: 5 },
    rules: [
      { key: 'income', label: 'Household income and repayments within the RBI limits', ok: true, detail: '₹2,58,000 a year (limit ₹3,00,000) · repayments up to 50% of income' },
      { key: 'bureau', label: 'Credit bureau rules passed', ok: true, detail: 'Score 742 · 1 microfinance lenders · overdue ₹0' },
      { key: 'bureau_age', label: 'Credit report not older than 30 days', ok: true, detail: '2 days old' },
      { key: 'group', label: 'Group passed the GRT', ok: true, detail: 'Durga Mahila · 5 members' },
      { key: 'kfs', label: 'Customer accepted the KFS; borrower and co-applicant signed', ok: true, detail: '₹20,000 · 24 months · version 2' },
      { key: 'documents', label: 'Required documents accepted', ok: reviewed, detail: reviewed ? '4 accepted' : waiting.map(n => `${n}: not reviewed`).join(' · ') },
      { key: 'amount', label: 'An amount the scheme allows', ok: true, detail: '₹10,000 to ₹20,000' },
    ],
    limits: { minAmount: 10000, amountStep: 1000, tenures: [12, 18, 24], eligibleAmount: 50000, maxAmount: 20000, note: null },
    documents: [
      document('BANK_PASSBOOK', 'Bank Passbook', reviewed ? 'accepted' : 'uploaded', 1033, 'First page: name, account number and IFSC'),
      document('HOUSE_PHOTO', 'House Photo (geo-tagged)', reviewed ? 'accepted' : 'uploaded', 1035, 'Front of the house'),
      document('VOTER_ID_FRONT', 'Voter ID (front)', 'accepted', 1014),
      document('VOTER_ID_BACK', 'Voter ID (back)', 'accepted', 1015),
    ],
    canReviewDocuments: s.permissions.includes('kyc:edit'),
    quote: { amount: 20000, tenureMonths: 24, frequencyLabel: 'Weekly', instalmentLabel: 'Weekly installment', instalment: 243, instalments: 104, monthlyEquivalent: 1053, totalRepayable: 25215.48, totalFees: 236, netDisbursal: 19764, revisedKfsRequired: false },
    termErrors: {},
    trail: [
      { key: 'filed', title: 'Customer onboarded', role: 'Field officer', by: 'Pinky Sharma', at: ago(80) },
      { key: 'grt', title: 'GRT passed', role: 'Branch Manager', by: 'Rajesh Tiwari', at: ago(50) },
      { key: 'kfs', title: 'Customer accepted the KFS (version 2)', role: 'Customer', by: 'Rekha Yadav', at: ago(31) },
      { key: 'submitted', title: 'Sent to credit', role: 'Field officer', by: 'Pinky Sharma', at: ago(30) },
    ],
    decision: null,
    canApprove: decides,
    canSendBack: decides,
    makerBlocked: false,
  };
};
/** 104 with other terms: the price follows the amount and the months. */
const priced = (loan: BranchLoan, amount: number, months: number): BranchLoan => {
  const n = Math.round((months * 52) / 12);
  const rate = 0.24 / 52;
  const instalment = Math.ceil((amount * rate) / (1 - (1 + rate) ** -n));
  const fees = Math.round(amount * 0.0118);
  const outside = amount < loan.limits.minAmount || amount > loan.limits.maxAmount;
  return {
    ...loan,
    quote: { ...loan.quote!, amount, tenureMonths: months, instalment, instalments: n, totalRepayable: instalment * n, totalFees: fees, netDisbursal: amount - fees, revisedKfsRequired: amount !== loan.asked.amount || months !== loan.asked.tenureMonths },
    termErrors: outside ? { amount: 'Enter ₹10,000 to ₹20,000' } : {},
  };
};

// --------------------------------------------------------------- the GRT ----
const GRT_MEMBERS = [[101, 'Usha Prajapati', 25000], [103, 'Kavita Rawat', 20000], [104, 'Nirmala Devi', 30000], [105, 'Seema Pal', 20000]] as const;
const groupOf = (id: number, status: Group['status'] = 'GRT requested'): Group => ({
  id, code: null, name: 'Radha Mahila', status, statusText: status,
  center: { id: 21, code: 'BAN-C21', name: 'Banthra', status: 'Forming', meetingFrequency: 'WEEKLY', meetingDay: 3, meetingTime: '10:00', officer: PINKY },
  size: { min: 4, max: 10, members: GRT_MEMBERS.length },
  members: GRT_MEMBERS.map(([customerId, name, amount]) => ({ customerId, name, amount, frequency: 'WEEKLY', pledgeSigned: { mode: 'SIGN', at: ago(120) }, distanceM: 240, chip: { label: 'KYC + CB ✓', tone: 'success' }, verify: [] })),
  checks: [
    { key: 'relatives', label: 'No close relatives in the group', status: 'passed', detail: 'Confirmed by the officer' },
    { key: 'distance', label: 'All members live within 1 km', status: 'passed', detail: 'Measured from the live photo spot' },
    { key: 'pledge', label: 'Joint-liability pledge signed by all', status: 'passed', detail: '4 of 4 signed' },
    { key: 'kyc_cb', label: 'KYC and credit check done for all', status: 'passed', detail: null },
  ],
  noRelativesAttested: true,
  pledge: { mode: 'REQUIRED', version: 'pledge-v2', text: { en: '', hi: '' }, signed: 4, total: 4 },
  cgt: {
    mode: 'REQUIRED',
    sessions: [1, 2, 3].map(sessionNo => ({ id: 40 + sessionNo, sessionNo, status: 'Done', startedAt: ago(24 * (9 - sessionNo)), endedAt: ago(24 * (9 - sessionNo) - 1), present: 4, total: 4, conductedBy: 'Pinky Sharma' })),
    done: 3, next: null, topics: [], minMinutes: 45, grtDueBy: day(9),
  },
  grt: status === 'Active'
    ? { attempt: 1, status: 'Passed', scheduledFor: inDays(0, 11), conductedBy: 'Rajesh Tiwari' }
    : status === 'GRT scheduled' ? { attempt: 1, status: 'Scheduled', proposedFor: inDays(0, 11), scheduledFor: inDays(0, 11) } : { attempt: 1, status: 'Requested', proposedFor: inDays(1, 11) },
  grtChecklist: {
    group: [
      { key: 'allPresent', label: 'All members present', required: true }, { key: 'atCenter', label: 'Meeting held at the center', required: false },
      { key: 'noRelatives', label: 'No close relatives in the group', required: true }, { key: 'withinOneKm', label: 'Members live within 1 km', required: true },
      { key: 'pledgeUnderstood', label: 'Pledge understood by all', required: true },
    ],
    member: [
      { key: 'knowsAmount', label: 'Knows the loan amount and installment' }, { key: 'knowsSchedule', label: 'Knows the frequency and meeting day' },
      { key: 'understandsJointLiability', label: 'Understands joint liability' }, { key: 'purposeCredible', label: 'The purpose is credible' }, { key: 'houseVisited', label: 'House visited' },
    ],
  },
  nextAction: { key: 'wait_grt', text: 'GRT by the Branch Manager', waitingOn: 'branch_manager' },
} as unknown as Group);

// ---------------------------------------------------------------- payouts ----
const PAYOUTS: BranchPayouts = {
  summary: { prepare: { count: 2, amount: 35000 }, approve: { count: 1, amount: 15000 }, failed: { count: 1, amount: 20000 }, withBank: { count: 0, amount: 0 }, paidToday: { count: 1, amount: 15000 } },
  items: [
    { applicationId: 132, customerId: 240, name: 'Sunita Devi', group: 'Durga Mahila', center: 'Kothi', loanAmount: 15000, netAmount: null, state: 'READY', owner: 'operations', text: 'All papers are done: Operations pays the loan', open: [], done: 6, total: 6, requestedBy: null, ownHand: null },
    { applicationId: 128, customerId: 229, name: 'Savita Devi', group: 'Ganga Mahila', center: 'Gosainganj', loanAmount: 15000, netAmount: 14823, state: 'REQUESTED', owner: 'operations', text: 'Operations asked for the payout; a second person approves it', open: [], done: 6, total: 6, requestedBy: 'Manoj Pandey', ownHand: null },
    { applicationId: 68, customerId: 62, name: 'Durga Verma', group: 'Laxmi Mahila', center: 'Kothi', loanAmount: 20000, netAmount: null, state: 'PAPERS', owner: 'officer', text: 'Not signed within 24 hours: send it again', open: [{ key: 'agreement', label: 'Loan agreement signed', owner: 'officer' }], done: 4, total: 6, requestedBy: null, ownHand: null },
    { applicationId: 56, customerId: 51, name: 'Bina Yadav', group: 'Ganga Mahila', center: 'Gosainganj', loanAmount: 20000, netAmount: 19764, state: 'RETRY', owner: 'officer', text: 'A payout to ••3456 did not go through — add another account', open: [{ key: 'bank', label: 'Bank account checked with ₹1', owner: 'officer' }], done: 4, total: 5, requestedBy: 'Manoj Pandey', ownHand: null },
  ],
  paid: [{ applicationId: 123, customerId: 215, name: 'Usha Gautam', group: 'Jyoti Mahila', center: 'Nagram', loanAmount: 15000, netAmount: 14823, paidAt: ago(3), utr: 'MOCK132204156490', loanAccountId: 50 }],
};
const payoutOf = (id: number, s: SampleStaff): BranchPayout => {
  const item = PAYOUTS.items.find(p => p.applicationId === id) ?? PAYOUTS.items[0];
  const requested = item.state === 'REQUESTED';
  const ready = item.state === 'READY' || requested;
  const prepares = s.permissions.includes('disbursement:write');
  const approves = s.permissions.includes('disbursement:edit');
  return {
    applicationId: id, applicationNo: `APP-26-${String(id).padStart(5, '0')}`, loanAmount: item.loanAmount,
    group: { id: 25, name: item.group ?? '' }, center: { id: 44, name: item.center ?? '' }, customer: { id: item.customerId, name: item.name, customerNo: `CUS-${String(item.customerId).padStart(6, '0')}` }, agent: PINKY,
    status: { state: item.state, owner: item.owner, text: item.text, netAmount: 14823, mode: requested ? 'IMPS' : null, utr: null, requestedAt: requested ? ago(2) : null, paidAt: null },
    papers: {
      items: [
        { key: 'approval', label: 'Approval still valid', owner: 'credit', status: 'done', detail: 'Valid till 26/01/2027', action: null },
        { key: 'kfs', label: 'Customer accepted the KFS on the approved terms', owner: 'officer', status: 'done', detail: 'Version 2', action: null },
        { key: 'bank', label: 'Bank account checked with ₹1', owner: 'officer', status: item.state === 'RETRY' ? 'failed' : 'done', detail: 'State Bank of India ••3456', action: 'BANK_ACCOUNT' },
        { key: 'agreement', label: 'Loan agreement signed', owner: 'customer', status: item.state === 'PAPERS' ? 'todo' : 'done', detail: item.state === 'PAPERS' ? 'Send it to the borrower and the co-applicant' : 'Version 1 · signed by both', action: 'AGREEMENT' },
        { key: 'center_declaration', label: 'Center declaration signed', owner: 'officer', status: 'done', detail: '3 members present', action: null },
      ],
      done: item.done, total: item.total, ready,
      payout: { netAmount: 14823, loanAmount: item.loanAmount, fees: 177, instalment: 182, instalments: 104, frequency: 'WEEKLY' },
      bankAccount: { maskedNumber: 'XXXXXX3456', bankName: 'State Bank of India', beneficiaryName: item.name.toUpperCase(), nameMatchScore: 100 },
      insurance: null,
    },
    payout: requested ? { id: 56, attemptNo: 1, status: 'Requested', netAmount: 14823, bank: 'State Bank of India', account: '3456', utr: null, problem: null } : null,
    trail: [{ step: 'APPROVED', by: 'Amit Joshi', at: ago(70) }, { step: 'REQUESTED', by: requested ? 'Manoj Pandey' : null, at: requested ? ago(2) : null }, { step: 'AUTHORISED', by: null, at: null }, { step: 'PAID', by: null, at: null }],
    ownHand: requested && prepares ? 'REQUESTED' : null,
    can: { request: item.state === 'READY' && prepares, approve: requested && approves && !prepares, reject: requested && approves && !prepares, cancel: requested && prepares, refresh: false, insurance: false, accept: false },
  };
};

// ----------------------------------------------------- collections, cash ----
const member = (loanId: number, name: string, due: number, paid: number, state: string, mode: string | null = null, overdue = 0) => ({
  loanId, loanNo: `LS${String(loanId).padStart(10, '0')}`, customerId: loanId + 20, name, group: 'Laxmi Mahila', center: 'Kothi', agent: 'Pinky Sharma',
  due, paid, left: due - paid, mode, present: state === 'ABSENT' ? false : paid ? true : null, overdue, daysLate: overdue ? 14 : 0, missedBefore: overdue ? 1 : 0, state,
});
const MEMBERS: CollectionMembers = {
  ...COLLECTIONS.centers[0],
  center: { id: 7, code: 'BAN-C07', name: 'Kothi', time: '10:30', meeting: 'STARTED', agent: PINKY },
  groups: [
    { ...COLLECTIONS.groups[0], members: [member(11, 'Asha Devi', 1840, 1840, 'PAID', 'CASH'), member(12, 'Bina Yadav', 1840, 1840, 'PAID', 'UPI'), member(13, 'Chanda Kumari', 1840, 0, 'ABSENT', null, 1840), member(15, 'Durga Verma', 1840, 0, 'DUE')] },
    { ...COLLECTIONS.groups[1], members: [member(9, 'Sunita Devi', 1840, 1840, 'PAID', 'CASH'), member(10, 'Geeta Verma', 1840, 920, 'PART', 'CASH'), member(14, 'Meena Kumari', 1840, 0, 'DUE')] },
  ],
};
const weekOf = (s: SampleStaff): CollectionWeek => {
  const receipt = (id: number, amount: number, mode: string, status: string) => ({ id, receiptNo: `RCT-${String(id).padStart(8, '0')}`, amount, mode, reference: mode === 'UPI' ? '798306392432' : null, collectedAt: ago(20), collectedBy: PINKY, status, checkedBy: status === 'CHECKED' ? { id: 11, name: 'Deepak Yadav' } : null });
  const checks = s.permissions.includes('collections:edit');
  const approves = s.permissions.includes('collectionApprovals:edit');
  return {
    week: { from: day(-2), to: day(4) },
    totals: { expected: 12663, received: 2883, approved: 0, toCheck: 2450, toApprove: 433 },
    groups: [
      {
        groupId: 7, name: 'Laxmi Mahila', center: 'Kothi', noChecker: false, expected: 2792, received: 2450, approved: 0, overdue: 0, notPaid: 1,
        toCheck: { count: 3, amount: 2450 }, toApprove: { count: 0, amount: 0 }, checkIds: checks ? [94, 419, 93] : [], approveIds: [],
        cash: [{ officer: PINKY, needed: 1608, counted: 975, short: 633, toVerify: 1133 }],
        members: [
          { loanId: 11, loanNo: 'LS0000000011', customerId: 24, name: 'Asha Devi', expected: 1084, received: 0, overdue: 0, dueNow: 542, receipts: [], status: 'NOT_PAID' },
          { loanId: 12, loanNo: 'LS0000000012', customerId: 25, name: 'Bina Yadav', expected: 818, received: 818, overdue: 0, dueNow: 409, receipts: [receipt(94, 409, 'CASH', 'PENDING'), receipt(419, 409, 'UPI', 'PENDING')], status: 'TO_CHECK' },
          { loanId: 13, loanNo: 'LS0000000013', customerId: 26, name: 'Chanda Kumari', expected: 1632, received: 1632, overdue: 0, dueNow: 433, receipts: [receipt(93, 1632, 'CASH', 'PENDING')], status: 'TO_CHECK' },
        ],
      },
      {
        groupId: 13, name: 'Shakti Mahila', center: 'Kothi', noChecker: false, expected: 2598, received: 433, approved: 0, overdue: 0, notPaid: 2,
        toCheck: { count: 0, amount: 0 }, toApprove: { count: 1, amount: 433 }, checkIds: [], approveIds: approves ? [405] : [], cash: [],
        members: [
          { loanId: 47, loanNo: 'LS0000000047', customerId: 55, name: 'Bina Yadav', expected: 866, received: 433, overdue: 0, dueNow: 433, receipts: [receipt(405, 433, 'CASH', 'CHECKED')], status: 'TO_APPROVE' },
          { loanId: 48, loanNo: 'LS0000000048', customerId: 56, name: 'Chanda Kumari', expected: 866, received: 0, overdue: 0, dueNow: 433, receipts: [], status: 'NOT_PAID' },
        ],
      },
    ],
  };
};
const deposit = (id: number, amount: number, to: 'CASHIER' | 'BANK', status: string, hours: number, more: Partial<BranchDeposit> = {}): BranchDeposit => ({
  id, depositNo: `DEP-${String(id).padStart(8, '0')}`, amount, cashBefore: amount, left: 0, reason: null, denominations: { 500: 2, 100: 1, 20: 1, coins: 13 }, to,
  receivedBy: to === 'CASHIER' ? { id: 11, name: 'Deepak Yadav' } : null, reference: to === 'BANK' ? 'SLIP674696' : null, hasSlip: to === 'BANK', officer: PINKY, depositedAt: ago(hours),
  status, checkedBy: status === 'PENDING' ? null : 'Rajesh Tiwari', checkedAt: status === 'PENDING' ? null : ago(hours - 1), note: null, ...more,
});
const CASH: BranchCash = {
  limit: 50000, withAgents: 4438, toVerify: 1133, verifiedToday: 300,
  agents: [{ id: 19, name: 'Pinky Sharma', cashInHand: 3680, fromEarlierDays: 0, waiting: 1133 }, { id: 31, name: 'Rohit Verma', cashInHand: 758, fromEarlierDays: 758, waiting: 0 }],
  waiting: [deposit(169, 1133, 'CASHIER', 'PENDING', 5)],
  recent: [deposit(171, 300, 'BANK', 'VERIFIED', 8), deposit(170, 200, 'CASHIER', 'VERIFIED', 9, { cashBefore: 500, left: 300, reason: 'Rest goes to the bank' })],
};
const AUTOPAY: BranchAutopay = {
  today: day(),
  items: [
    { loanId: 29, loanNo: 'LS0000000029', name: 'Hema Rawat', group: 'Ganga Mahila', center: 'Gosainganj', due: 500, amount: 500, canSend: true, why: null, debit: null },
    { loanId: 50, loanNo: 'LS0000000050', name: 'Savita Devi', group: 'Jyoti Mahila', center: 'Nagram', due: 325, amount: 325, canSend: true, why: null, debit: null },
    { loanId: 11, loanNo: 'LS0000000011', name: 'Asha Devi', group: 'Laxmi Mahila', center: 'Kothi', due: 542, amount: 0, canSend: false, why: 'The mandate does not cover today', debit: { id: 4, status: 'FAILED', amount: 542, reason: 'insufficient balance', sentAt: ago(30) } },
  ],
};

// ------------------------------------------------ files, business, team ----
const file = (customerId: number, name: string, step: string, pending: string, days: number, agent = PINKY, amount: number | null = null) => ({
  customerId, customerNo: `CUS-${String(customerId).padStart(6, '0')}`, name, step, pending, days, amount, agent, group: null, center: null, sentBack: false,
});
const FILE_ITEMS = [
  file(10, 'Sunita Devi', 'KYC', 'Aadhaar KYC next', 15), file(7, 'Asha Rani', 'KYC', 'Consent OTP next', 9, ROHIT), file(84, 'Neha Singh', 'KYC', 'Consent OTP next', 2), file(83, 'Jyoti Rawat', 'KYC', 'Live photo next', 1, ROHIT),
  file(52, 'Aarti Pal', 'INCOME', 'Household Income next', 12, ROHIT), file(53, 'Lalita Devi', 'INCOME', 'Household Income next', 3),
  file(60, 'Renu Yadav', 'LOAN_FORM', 'Loan application next', 2, PINKY, 20000), file(61, 'Radha Sahu', 'GROUP', 'Choose the village center', 6, PINKY, 30000),
  file(62, 'Vimla Rawat', 'CONFIRMATION', 'Loan confirmation next', 2, ROHIT, 25000), file(11, 'Rekha Yadav', 'CREDIT', 'With credit team', 9, PINKY, 20000),
  file(63, 'Durga Verma', 'PAPERS', 'Loan papers before payout', 4, PINKY, 20000),
];
const filesOf = (step?: string): BranchFiles => ({ oldDays: 7, total: 29, steps: STEPS, items: FILE_ITEMS.filter(f => !step || f.step === step) });
const BUSINESS: BranchBusiness = {
  ...MONTH,
  today: { paidOut: 35000, loans: 1, customers: 3, sentToCredit: 2, approved: 1, rejected: 0 },
  trend: [['07', 310000], ['08', 365000], ['09', 342000], ['10', 428000], ['11', 497000], ['12', 540000]].map(([m, amount]) => ({ month: `2026-${m}`, amount: Number(amount), loans: Math.round(Number(amount) / 30000) })),
  schemes: [{ name: 'Income Generation', amount: 290000, loans: 10 }, { name: 'Agri / Kisan', amount: 175000, loans: 6 }, { name: 'Emergency', amount: 75000, loans: 2 }],
  agents: [{ id: 19, name: 'Pinky Sharma', paidOut: 240000, loans: 8, customers: 14, approved: 9 }, { id: 31, name: 'Rohit Verma', paidOut: 170000, loans: 6, customers: 9, approved: 6 }],
};
const teamOf = (s: SampleStaff): BranchTeam => {
  const money = s.permissions.includes('collections:read');
  return {
    missing: [],
    agents: AGENTS.map((a, i) => ({ ...a, today: money ? COLLECTIONS.agents[i] : null, cashInHand: money ? CASH.agents[i].cashInHand : null, cashFromEarlier: money ? CASH.agents[i].fromEarlierDays : null })),
    staff: s.permissions.includes('users:read') ? SAMPLE_STAFF.filter(x => x.id !== s.id).map(x => ({ id: x.id, name: x.name, code: x.code, role: x.role, mobile: x.mobile, branch: 'Lucknow Branch', sells: false, blocked: false })) : [],
  };
};
const personOf = (id: number, s: SampleStaff): TeamMember => {
  const team = teamOf(s);
  const agent = team.agents.find(a => a.id === id);
  const other = SAMPLE_STAFF.find(x => x.id === id);
  const manages = s.permissions.includes('users:edit') && id !== s.id;
  if (!agent) return { id, name: other?.name ?? 'Staff', code: other?.code ?? null, role: other?.role ?? null, mobile: other?.mobile ?? null, sells: false, blocked: false, can: { block: manages } };
  return {
    ...agent,
    centers: agent.today ? COLLECTIONS.centers.filter(c => c.agent?.id === id) : [],
    files: FILE_ITEMS.filter(f => f.agent.id === id),
    products: [{ id: 2, name: 'Agri / Kisan', chosen: true }, { id: 3, name: 'Emergency', chosen: true }, { id: 1, name: 'Income Generation', chosen: true }],
    otherProducts: [],
    can: { products: manages, handOver: manages, block: manages },
  };
};
const STAFF_KYC: StaffKyc = {
  employee: { id: 24, name: 'Aman Gupta', code: 'EMP0024', role: 'Loan Agent', branch: 'Lucknow Branch', mobile: '9839010044' },
  mine: true, kycStatus: 'Under Review', rejectionReason: null,
  steps: [
    { id: 63, task_name: 'KYC Document Upload', task_kind: 'Upload', step_order: 1, status: 'Approved', acted_by_name: 'Suresh Chandra', acted_at: ago(20), approvers: [{ id: 13, name: 'Suresh Chandra', roleName: 'Relationship Manager' }] },
    { id: 64, task_name: 'KYC Review', task_kind: 'Approval', step_order: 2, status: 'Pending', acted_by_name: null, acted_at: null, approvers: [{ id: 6, name: 'Rajesh Tiwari', roleName: 'Branch Manager' }] },
    { id: 65, task_name: 'Final Approval', task_kind: 'Approval', step_order: 3, status: 'Pending', acted_by_name: null, acted_at: null, approvers: [{ id: 22, name: 'Shalini Kapoor', roleName: 'HR Manager' }] },
  ],
  currentStep: { id: 64, task_name: 'KYC Review', task_kind: 'Approval', step_order: 2, status: 'Pending', acted_by_name: null, acted_at: null },
};
const STAFF_DOCUMENTS = ['Aadhaar', 'PAN', 'Photo'].map((doc_type, i) => ({ id: i + 1, doc_type, file_name: `${doc_type.toLowerCase()}.png`, mime_type: 'image/png', uploaded_by_name: 'Suresh Chandra', uploaded_at: ago(20) }));
const PHONES: Phones = {
  items: [{ id: 3, status: 'Pending', agent: { id: 31, name: 'Rohit Verma', role: 'Field Officer', staffId: 'EMP0031', mobile: '9839010031' }, branch: 'Lucknow Branch', device: { name: 'Redmi 13C', platform: 'android', appVersion: '1.0.0' }, requestedAt: ago(2), decidedAt: null, decidedBy: null, rejectReason: null }],
  blocked: [{ agent: { id: 8, name: 'Amit Joshi', role: 'Credit Manager', staffId: 'EMP0008' }, since: ago(5), until: day(3), reason: 'On leave this week', by: 'Rajesh Tiwari' }],
  counts: { Pending: 1, Approved: 9, Rejected: 0, Replaced: 2 },
};
const PRODUCTS: Product[] = [
  { id: 2, code: 'MF_AGRI_KISAN', productName: 'Agri / Kisan', loanType: 'JLG', minAmount: 10000, maxAmount: 50000, minTenure: 12, maxTenure: 24, roiFrom: 24, roiTo: 24, loanPurposes: ['Seeds & fertiliser', 'Dairy – buffalo'] },
  { id: 5, code: 'BL01', productName: 'Business / MSME Loan', loanType: 'IND', minAmount: 100000, maxAmount: 2000000, minTenure: 12, maxTenure: 60, roiFrom: 14, roiTo: 22 },
  { id: 3, code: 'MF_EMERGENCY', productName: 'Emergency', loanType: 'JLG', minAmount: 2000, maxAmount: 10000, minTenure: 6, maxTenure: 12, roiFrom: 24, roiTo: 24, loanPurposes: ['Medical emergency'] },
  { id: 1, code: 'MF_INCOME_GEN', productName: 'Income Generation', loanType: 'JLG', minAmount: 10000, maxAmount: 50000, minTenure: 12, maxTenure: 24, roiFrom: 24, roiTo: 24, loanPurposes: ['Dairy – buffalo', 'Tailoring'] },
];
const leadFile = (id: number): LeadFile => {
  const l = LEADS.items.find(x => x.id === id) ?? LEADS.items[0];
  return {
    ...l, id, lists: LISTS, agents: AGENTS.map(a => ({ id: a.id, name: a.name, mobile: a.mobile })),
    events: l.stage === 'NEW' ? [] : [
      { id: 2, kind: 'VISIT', outcome: 'Interested', note: 'House seen, papers are ready', at: ago(48), by: 'Sanjay Kumar' },
      { id: 1, kind: 'CALL', outcome: 'Call back', note: null, at: ago(120), by: 'Sanjay Kumar' },
    ],
  };
};

// ---------------------------------------------------------------- router ----
type Handler = (m: RegExpMatchArray, config: ApiRequestConfig, s: SampleStaff) => unknown;
const route = (method: string, path: string, handler: Handler): [string, RegExp, Handler] => [method, new RegExp(`^${path.replace(/:\w+/g, '(\\d+)')}$`), handler];
const num = (m: RegExpMatchArray) => Number(m[1]);
const ROUTES = [
  route('GET', '/mobile/menu', (_, __, s) => menuOf(s)),
  // 154 to 169: the document's samples of 30 Dec 2026, one line of each list.
  route('GET', '/mobile/branch/applications', () => ({
    items: [
      { id: 242, customerNo: 'CUS-000242', name: 'Rekha Yadav', mobile: 'XXXXXX7543', chip: { label: 'Submitted', tone: 'info', icon: 'send' }, step: 7, stage: 'With credit team', screen: 'APPLICATION_STATUS', totalSteps: 10, amount: 20000, product: 'Agri / Kisan', score: 742, date: '27 Dec', group: { id: 25, name: 'Durga DYY', status: 'Active' }, center: { id: 44, name: 'Center YVC805' }, application: { id: 133, applicationNo: 'APP-26-00133', status: 'Submitted' }, loanAccountId: null, officer: { id: 19, name: 'Pinky Sharma' } },
      { id: 245, customerNo: 'CUS-000245', name: 'Savita Devi', mobile: 'XXXXXX5205', chip: { label: 'Draft', tone: 'neutral', icon: 'dashed', dashed: true }, step: 2, stage: 'Household Income next', screen: 'INCOME_ASSESSMENT', totalSteps: 10, amount: null, product: 'Scheme not chosen yet', score: 742, date: '27 Dec', group: null, center: null, application: { id: 136, applicationNo: 'APP-26-00136', status: 'Draft' }, loanAccountId: null, officer: { id: 19, name: 'Pinky Sharma' } },
    ],
    total: 127, counts: { all: 127, draft: 40, submitted: 13, sentBack: 2, sanctioned: 16, disbursed: 35, rejected: 10, cancelled: 11 }, nextCursor: 208,
  })),
  route('GET', '/mobile/branch/credit', () => ({ items: [{ id: 134, applicationNo: 'APP-26-00134', status: 'Rejected', customer: { id: 243, name: 'Meena Kumari', customerNo: 'CUS-000243' }, product: 'Agri / Kisan', amount: 20000, tenureMonths: 24, frequency: 'WEEKLY', sanctionedAmount: null, score: 742, branch: 'Lucknow Branch', officer: 'Pinky Sharma', center: 'Center YVC805', group: null, at: '2026-12-27T03:54:39.788Z' }] })),
  route('GET', '/mobile/branch/groups', () => ({ items: [
    { id: 26, code: 'BAN-C46-G01', name: 'Tap Mahila', status: 'Active', statusText: 'GRT passed', memberCount: 4, center: { id: 46, code: 'BAN-C46', name: 'Tap Center 16818' }, branch: 'Lucknow Branch', officer: 'Pinky Sharma', grt: { status: 'Passed', proposedFor: '2026-12-27T05:30:00.000Z', scheduledFor: null } },
    { id: 16, code: null, name: 'Durga DCB', status: 'GRT requested', statusText: 'GRT requested', memberCount: 4, center: { id: 21, code: 'BAN-C21', name: 'Center PBI965' }, branch: 'Lucknow Branch', officer: 'Pinky Sharma', grt: { status: 'Requested', proposedFor: '2026-12-25T09:30:00.000Z', scheduledFor: null } },
    { id: 1, code: null, name: 'Group1', status: 'Forming', statusText: 'Forming', memberCount: 1, center: { id: 1, code: 'SIS-C01', name: 'Center One' }, branch: 'Lucknow Branch', officer: 'Pinky Sharma', grt: null },
  ] })),
  route('GET', '/mobile/branch/meetings', () => ({ items: [
    { centerId: 7, center: 'Kothi', branch: 'Lucknow Branch', date: '2026-12-26', closedAt: '2026-12-26T17:46:59.805Z', officer: { id: 19, name: 'Pinky Sharma' }, cashReceipts: 866, cashCounted: 866, difference: 0, reason: null, denominations: { 200: 4, coins: 66 }, due: 50062.55, paid: 7, loans: 14, absent: 3, byMode: { upi: 46165.55, cash: 866, autopay: 0 }, members: 20, notPaid: 6, overdue: 0, partial: 1, present: 17, collected: 47031.55, startedAt: '2026-12-26T17:31:13.123Z', cashByOthers: 0 },
    { centerId: 1, center: 'Center One', branch: 'Lucknow Branch', date: '2023-10-12', closedAt: '2023-10-12T08:10:43.862Z', officer: { id: 19, name: 'Pinky Sharma' }, cashReceipts: 0, cashCounted: 243, difference: 243, reason: 'Dec 30 Amount Paid', denominations: { 20: 2, 200: 1, coins: 3 }, due: 0, paid: 0, loans: 0, absent: 0, byMode: { upi: 0, cash: 0, autopay: 0 }, members: 1, notPaid: 0, overdue: 0, partial: 0, present: 1, collected: 0, startedAt: '2026-12-23T08:08:53.058Z', cashByOthers: 0 },
  ] })),
  route('GET', '/mobile/branch/departments', () => ({ total: 2, items: [
    { id: 1, name: 'Sales', status: 'Active', people: [{ id: 19, name: 'Pinky Sharma', code: 'EMP0019', role: 'Field Officer', mobile: '9810000019', branch: 'Lucknow Branch', sells: true, blocked: false, designation: 'Loan Agent', status: 'Active', kycStatus: 'Verified' }] },
    { id: 6, name: 'HR & Admin', status: 'Active', people: [] },
  ] })),
  route('GET', '/mobile/branch/staff-kyc', () => ({ items: [{ id: 24, name: 'Aman Gupta', employee_code: 'EMP0024', role_name: 'Loan Agent', branch_name: 'Lucknow Branch', org_unit_name: null, currentStep: { id: 63, task_name: 'KYC Document Upload', task_kind: 'Upload', step_order: 1, created_at: '2027-01-01T07:58:33.991Z' }, totalSteps: 3, reopenedAfterReject: false, onBehalfOfName: null }] })),
  route('GET', '/mobile/branch/leave-covers', () => ({
    today: day(), canManage: true,
    items: [{ id: 1, state: 'LATER', away: { id: 6, name: 'Rajesh Tiwari' }, standIn: { id: 8, name: 'Amit Joshi' }, fromDate: '2026-12-31', toDate: '2027-01-02', reason: 'Annual leave', setBy: 'Rajesh Tiwari', canCancel: true }],
    away: [{ id: 8, name: 'Amit Joshi', role: 'Credit Manager' }, { id: 6, name: 'Rajesh Tiwari', role: 'Branch Manager' }],
    standIns: [{ id: 8, name: 'Amit Joshi', role: 'Credit Manager' }, { id: 10, name: 'Manoj Pandey', role: 'Operations Executive' }],
  })),
  [ 'GET', /^\/mobile\/branch\/lists\/(\w+)$/, (m: RegExpMatchArray) => ({ key: m[1], label: 'Document master', today: day(), total: 25, items: [{ title: 'Aadhaar Card', text: 'Identity, JPEG, PNG, PDF', value: null, date: null }, { title: 'PAN Card', text: 'Identity, JPEG, PNG, PDF', value: 'Required', date: null }] }) ] as [string, RegExp, Handler],
  route('GET', '/mobile/phones', () => PHONES),
  route('GET', '/mobile/branch/home', (_, __, s) => homeOf(s)),
  route('GET', '/mobile/branch/approvals', (_, __, s) => approvalsOf(s)),
  route('GET', '/mobile/branch/news', () => ({ items: NEWS, unread: NEWS.filter(n => !n.read).length, nextCursor: null })),
  route('GET', '/mobile/branch/audit', () => ({ items: NEWS, nextCursor: null })),
  route('GET', '/mobile/branch/loans/:id', (m, c, s) => {
    const loan = loanOf(num(m), s);
    return c.params?.amount ? priced(loan, Number(c.params.amount), Number(c.params.tenureMonths ?? loan.asked.tenureMonths)) : loan;
  }),
  route('POST', '/mobile/branch/loans/:id/approve', (m, _, s) => ({ ...loanOf(num(m), s), canApprove: false, canSendBack: false, decision: { outcome: 'SANCTIONED', at: new Date().toISOString(), by: s.name, reason: null } })),
  route('GET', '/mobile/groups/:id', m => groupOf(num(m), num(m) === 17 ? 'GRT scheduled' : 'GRT requested')),
  route('POST', '/mobile/groups/:id/grt/schedule', m => groupOf(num(m), 'GRT scheduled')),
  route('POST', '/mobile/groups/:id/grt', m => groupOf(num(m), 'Active')),
  route('GET', '/mobile/branch/payouts', () => PAYOUTS),
  route('GET', '/mobile/branch/payouts/:id', (m, _, s) => payoutOf(num(m), s)),
  route('POST', '/mobile/branch/payouts/:id/request', () => ({ disbursementId: 56, status: 'Requested', netAmount: 14823, utr: null, failureReason: null })),
  route('POST', '/mobile/branch/payout-requests/:id/approve', () => ({ disbursementId: 56, status: 'Success', netAmount: 14823, utr: 'MOCK669124826127', failureReason: null })),
  route('POST', '/mobile/branch/payout-requests/:id/\\w+', () => ({ disbursementId: 56, status: 'Rejected', netAmount: 14823, utr: null, failureReason: null })),
  route('GET', '/mobile/branch/collections', () => COLLECTIONS),
  route('GET', '/mobile/branch/collections/members', (_, c) => (c.params?.missed ? { ...MEMBERS, groups: MEMBERS.groups.map(g => ({ ...g, members: g.members.filter(x => x.state === 'ABSENT' || x.state === 'NOT_PAID') })).filter(g => g.members.length) } : c.params?.groupId ? { ...MEMBERS, center: null, groups: MEMBERS.groups.filter(g => g.id === Number(c.params!.groupId)) } : MEMBERS)),
  route('GET', '/mobile/branch/collections/week', (_, __, s) => weekOf(s)),
  route('POST', '/mobile/branch/collections/week', (_, __, s) => ({ group: { ...weekOf(s).groups[0], checkIds: [], approveIds: [] }, repeated: false })),
  route('GET', '/mobile/branch/cash', () => CASH),
  route('GET', '/mobile/branch/deposits/:id', (m, _, s) => {
    const d = [...CASH.waiting, ...CASH.recent].find(x => x.id === num(m)) ?? CASH.waiting[0];
    return { ...d, id: num(m), stillWithAgent: 758, canCheck: d.status === 'PENDING' && s.permissions.includes('deposits:edit') };
  }),
  route('POST', '/mobile/branch/deposits/:id/check', (m, c, s) => ({ ...CASH.waiting[0], id: num(m), status: (c.body as { ok: boolean }).ok ? 'VERIFIED' : 'REJECTED', checkedBy: s.name, checkedAt: new Date().toISOString(), canCheck: false })),
  route('GET', '/mobile/branch/autopay', () => AUTOPAY),
  route('POST', '/mobile/branch/autopay/:id', (m, c) => ({ id: 112, loanId: num(m), status: 'SENT', amount: (c.body as { amount: number }).amount, reason: null, sentAt: new Date().toISOString(), outcome: 'pending' })),
  route('GET', '/mobile/branch/files', (_, c) => filesOf(c.params?.step ? String(c.params.step) : undefined)),
  route('GET', '/mobile/branch/business', () => BUSINESS),
  route('GET', '/mobile/branch/team', (_, __, s) => teamOf(s)),
  route('GET', '/mobile/branch/team/:id', (m, _, s) => personOf(num(m), s)),
  route('GET', '/mobile/branch/team/:id/open-work', () => ({ customers: 172, applications: 71, centers: 46, fieldVisits: 0 })),
  route('GET', '/mobile/branch/staff-kyc/:id', m => ({ ...STAFF_KYC, employee: { ...STAFF_KYC.employee, id: num(m) } })),
  route('GET', '/mobile/branch/staff-kyc/:id/documents', () => ({ items: STAFF_DOCUMENTS })),
  route('GET', '/mobile/products', () => ({ items: PRODUCTS })),
  route('GET', '/mobile/business-leads', () => LEADS),
  route('GET', '/mobile/business-leads/:id', m => leadFile(num(m))),
  route('POST', '/mobile/business-leads', (_, c) => ({ ...leadFile(74), ...(c.body as object), id: 78, stage: 'NEW', when: 'COMING', events: [] })),
  route('PATCH', '/mobile/business-leads/:id', (m, c) => ({ ...leadFile(num(m)), ...(c.body as object) })),
  route('POST', '/mobile/business-leads/:id/give', (m, c) => ({ ...leadFile(num(m)), stage: 'GIVEN', nextCallAt: null, when: null, agent: AGENTS.find(a => a.id === (c.body as { agentId: number }).agentId) ?? PINKY })),
  route('POST', '/mobile/business-leads/:id/reopen', (m, c) => ({ ...leadFile(num(m)), stage: 'TALKED', reason: null, when: 'COMING', ...(c.body as object) })),
  route('POST', '/mobile/business-leads/:id/log', (m, c) => {
    const b = c.body as { outcome: string; nextCallAt?: string; reason?: string };
    return { ...leadFile(num(m)), stage: b.reason ? 'CLOSED' : b.outcome === 'Interested' ? 'INTERESTED' : 'TALKED', reason: b.reason ?? null, nextCallAt: b.nextCallAt ?? null, when: b.nextCallAt ? 'COMING' : null };
  }),
];

/** Answers one branch API from the samples, as the person `staff`. A path without a sample answers `{}`, like a save without a body. */
export const sampleAnswer = (staffCode: string) => async <T>(config: ApiRequestConfig): Promise<T> => {
  const s = sampleStaff(staffCode) ?? SAMPLE_STAFF[0];
  const method = config.method ?? 'GET';
  for (const [m, pattern, handler] of ROUTES) {
    const match = m === method ? config.url.match(pattern) : null;
    if (match) return JSON.parse(JSON.stringify(handler(match, config, s))) as T;
  }
  if (method === 'GET') throw { status: 404, code: 'NOT_FOUND', message: 'There is no sample for this screen yet.' };
  return {} as T;
};
