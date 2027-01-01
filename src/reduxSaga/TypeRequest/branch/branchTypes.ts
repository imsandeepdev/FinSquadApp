/**
 * The branch's part of the app (BRANCH_APP_API.md of 30 Dec 2026, APIs 94 to 169): the menu, Home, approvals, loans at credit,
 * payouts, collections and cash, files, business, team, staff KYC, the audit log, loan products and business leads.
 * A part the person may not see comes as null: the block is left out, never shown as 0.
 */
import { CustomerDocument } from '../onboarding';

type Named = { id: number; name: string };

// ------------------------------------------------------------- 94: menu ----
export interface MenuItem {
  key: string;
  label: string;
  /** The name for the bottom bar. */
  short?: string | null;
  about?: string | null;
  icon?: string | null;
  /** How much waits for this person; null when the feature counts nothing. */
  waiting?: number | null;
  /** A setup page of the panel: no screen of its own, the one list screen reads it (169) by `key`. */
  list?: boolean;
}
export interface Menu {
  /** FIELD: sells group loans, Home is 74. BRANCH: everyone else. */
  home: 'FIELD' | 'BRANCH';
  /** Up to three keys for the bottom bar, between Home and Menu. */
  tabs: string[];
  groups: { name: string; items: MenuItem[] }[];
  /** Buttons inside other screens: newCustomer, newCenter. */
  buttons: string[];
  permissions: string[];
}

// ----------------------------------------------------- 95 to 99: phones ----
export type PhoneStatus = 'Pending' | 'Approved' | 'Rejected' | 'Replaced';
export interface Phone {
  id: number;
  status: PhoneStatus;
  agent: { id: number; name: string; role: string | null; staffId: string | null; mobile: string | null };
  branch: string | null;
  device: { name: string | null; platform: string | null; appVersion: string | null };
  alsoUsedBy?: string | null;
  requestedAt: string | null;
  decidedAt: string | null;
  decidedBy: string | null;
  rejectReason: string | null;
  blocked?: boolean;
}
export interface BlockedLogin {
  agent: { id: number; name: string; role?: string | null; staffId?: string | null };
  since: string | null;
  until: string | null;
  reason: string | null;
  by: string | null;
}
export interface Phones {
  items: Phone[];
  blocked: BlockedLogin[];
  counts: Record<PhoneStatus, number>;
}

// ------------------------------------------- 100, 101: Home and approvals ----
/** A type the app does not know is still listed, without a screen. */
export type TaskType = 'LOAN' | 'DOCUMENTS' | 'GRT' | 'PREPARE' | 'PAYOUT' | 'PAYOUT_FAILED' | 'PAYOUT_CHECK' | 'AUTOPAY_CHECK' | 'CHECK' | 'APPROVE' | 'DEPOSIT' | 'AUTOPAY' | 'PHONE' | 'STAFF_KYC';
export interface TaskNote {
  /** DOCUMENTS, REQUESTED, SCHEDULED, PAPERS, REFUSED, FAILED, DIFFERS, PROPOSED, HELD, SENT, BANK, CASHIER, UPLOAD. */
  code: string;
  count?: number | null;
  day?: string | null;
  text?: string | null;
  reference?: string | null;
}
export interface Task {
  type: TaskType | string;
  /** LOAN, DOCUMENTS, PAYOUT, PREPARE: the application; GRT, CHECK, APPROVE: the group; DEPOSIT, PHONE, STAFF_KYC: their own. */
  id: number;
  title: string;
  amount: number | null;
  count: number | null;
  place: string | null;
  by: string | null;
  at: string;
  note: TaskNote | null;
  ready?: boolean;
  customerId?: number | null;
  payoutId?: number | null;
  /** Waits for more than 2 days. */
  late: boolean;
}
/** One line of the bell, of "done today" and of the audit log. */
export interface Activity {
  id: number;
  at: string;
  kind: string;
  tone: 'success' | 'info' | 'warning' | 'danger';
  title: string;
  detail: string | null;
  about: string | null;
  by: string | null;
  customerId: number | null;
  read?: boolean;
}
export interface Approvals {
  items: Task[];
  /** Kinds that could not be loaded. */
  failed: string[];
  done: Activity[];
}
export interface ActivityPage {
  items: Activity[];
  unread?: number;
  nextCursor: number | null;
}

export interface AttentionItem {
  /** CASH_OLD, MEETING_LATE, MEETINGS_LATE, MISSED, KYC, FILES_OLD, SENT_BACK, PAYOUT_OTHER, PROMISES; an unknown one is left out. */
  code: string;
  amount?: number | null;
  count?: number | null;
  old?: number | null;
  name?: string | null;
  text?: string | null;
  step?: string | null;
  personId?: number | null;
  customerId?: number | null;
  centerId?: number | null;
  applicationId?: number | null;
  mobile?: string | null;
}

/** due: to collect today; received: came; missed: the meeting is closed or the customer absent, and it is not paid; left: still to come. */
export interface MoneySum {
  due: number;
  received: number;
  missed: number;
  left: number;
  loans: number;
  paid: number;
  absent: number;
  missedCount: number;
  /** Today's installment paid on an earlier day: not in `due` or `received`. */
  advance?: number;
  overdue: number;
  overdueCount: number;
}
export interface MoneySummary extends MoneySum {
  cash: number;
  upi: number;
  autopay: number;
  bands: { from: number; to: number | null; customers: number; amount: number }[];
  promises: { today: number; broken: number };
}
export interface CenterMoney extends MoneySum {
  id: number;
  name: string;
  time: string | null;
  /** NONE, SCHEDULED, STARTED, CLOSED. */
  meeting: string;
  agent: Named | null;
}
export interface GroupMoney extends MoneySum {
  id: number;
  name: string;
  center: Named | null;
  agent: Named | null;
}
export interface AgentMoney extends MoneySum {
  id: number;
  name: string;
  meetings: number;
  meetingsClosed: number;
}
/** 121, and `money` of Home. */
export interface BranchCollections {
  today?: string;
  summary: MoneySummary;
  centers: CenterMoney[];
  groups: GroupMoney[];
  agents: AgentMoney[];
}
export interface Closing {
  meetings: { done: number; of: number; open: string[] };
  cash: { done: number; of: number; holders: { id: number; name: string; amount: number }[] };
  deposits: { done: number; of: number; amount: number };
  approvals: { done: number; of: number };
}
export interface FileStep {
  /** KYC, INCOME, LOAN_FORM, GROUP, CONFIRMATION, GRT, CREDIT, PAPERS, PAYOUT. */
  step: string;
  owner: 'AGENT' | 'BRANCH';
  count: number;
  old: number;
  pending: { text: string; count: number }[];
}
export interface Figures {
  paidOut: number;
  loans: number;
  customers: number;
  sentToCredit: number;
  approved: number;
  rejected: number;
  /** 133: days from "sent to credit" to the approval. */
  daysToApprove?: number | null;
}
export interface MonthFigures {
  month: Figures;
  lastMonth: Figures;
  running: { loans: number; outstanding: number };
}
export interface LeadSummary {
  open: number;
  openAmount: number;
  dueToday: number;
  missed: number;
  customers: number;
}
export interface BranchHome {
  today: string;
  updatedAt: string;
  /** Parts that could not be loaded: "Not loaded ... Try again". */
  missing: string[];
  unread: number;
  tasks: { total: number; late: number; items: Task[] } | null;
  attention: AttentionItem[] | null;
  money: BranchCollections | null;
  closing: Closing | null;
  files: { total: number; steps: FileStep[] } | null;
  month: MonthFigures | null;
  leads: (Partial<LeadSummary> & { items?: Lead[]; stages?: { stage: string; count: number }[] }) | null;
  agents: TeamPerson[] | null;
}

// ------------------------------------------------- 104 to 108: one loan ----
export interface LoanRule {
  key: string;
  label: string;
  ok: boolean;
  detail: string | null;
}
export interface BranchQuote {
  amount: number;
  tenureMonths: number;
  frequencyLabel?: string;
  instalmentLabel?: string;
  instalment: number;
  instalments: number;
  monthlyEquivalent?: number;
  totalRepayable: number;
  totalFees: number;
  netDisbursal: number;
  /** The customer did not accept these terms: the agent takes a new KFS first. */
  revisedKfsRequired?: boolean;
}
export interface TrailStep {
  key: string;
  title: string;
  role: string | null;
  by: string | null;
  at: string | null;
  note?: string | null;
}
export interface BranchLoan {
  application: { id: number; applicationNo: string; status: string; submittedAt: string | null; branch: string | null };
  customer: { id: number; name: string; customerNo: string };
  asked: { amount: number; tenureMonths: number; frequency: string; instalment: number; product: string; loanCycle: number };
  officer: Named | null;
  purpose: string | null;
  income: { income: number; expenses: number; otherInstalments: number; thisLoan: number } | null;
  bureau: { enquiries90d: number; score: number | null; activeLenders: number; outstanding: number; overdue: number; pulledAt: string | null } | null;
  center: { name: string; code: string | null } | null;
  group: { id: number; name: string; code: string | null; memberCount: number } | null;
  rules: LoanRule[];
  limits: { minAmount: number; amountStep: number; tenures: number[]; eligibleAmount: number; maxAmount: number; note: string | null };
  documents: (CustomerDocument & { documentId?: number })[];
  canReviewDocuments: boolean;
  quote: BranchQuote | null;
  /** By field (amount, tenureMonths), for the terms asked with ?amount=&tenureMonths=. */
  termErrors: Record<string, string>;
  trail: TrailStep[];
  decision: { outcome: string; at: string; by: string | null; reason: string | null; conditions?: { id: number; text: string; stage?: string | null; status?: string | null }[] } | null;
  canApprove: boolean;
  canSendBack: boolean;
  /** A condition of credit may be let go by this person (157). */
  canWaive?: boolean;
  makerBlocked: boolean;
}
export interface LoanQuery {
  id: number;
  amount?: number;
  tenureMonths?: number;
}
export interface ApproveLoanBody {
  amount: number;
  tenureMonths: number;
  conditions?: { text: string; stage: string }[];
}
export interface SendBackBody {
  reason: string;
  fixes?: ('INCOME' | 'APPLICATION')[];
  documentIds?: number[];
}
export interface RejectLoanBody {
  reason: string;
  customerReasonCode: string;
}
export interface ReviewDocumentBody {
  decision: 'Accepted' | 'Rejected';
  reason?: string;
}

// ---------------------------------------------------- 109, 110: the GRT ----
export interface GrtScheduleBody {
  date: string;
  time: string;
}
export interface GrtResultBody {
  groupChecks: Record<string, boolean>;
  members: { customerId: number; result: 'Pass' | 'Fail'; answers: Record<string, boolean>; failReason?: string }[];
  remarks?: string;
}

// ------------------------------------------------- 111 to 120: payouts ----
/** PAPERS (papers left), READY (ask for it), REQUESTED (a second person approves), SENT, CHECKING, RETRY (failed at the bank), PAID. */
export type PayoutState = 'PAPERS' | 'READY' | 'REQUESTED' | 'SENT' | 'CHECKING' | 'RETRY' | 'PAID';
export interface PayoutCount {
  count: number;
  amount: number;
}
export interface PayoutListItem {
  applicationId: number;
  customerId: number;
  name: string;
  applicationNo?: string;
  group: string | null;
  center: string | null;
  loanAmount: number;
  netAmount: number | null;
  state: PayoutState | string;
  owner: string | null;
  text: string | null;
  open: { key: string; label: string; owner: string }[];
  done: number;
  total: number;
  requestedBy: string | null;
  /** REQUESTED, SANCTIONED or FILED: this person had a hand in it. */
  ownHand: string | null;
}
export interface PaidPayout {
  applicationId: number;
  customerId: number;
  name: string;
  group: string | null;
  center: string | null;
  loanAmount: number;
  netAmount: number | null;
  paidAt: string | null;
  utr: string | null;
  loanAccountId: number | null;
}
export interface BranchPayouts {
  summary: Record<'prepare' | 'approve' | 'failed' | 'withBank' | 'paidToday', PayoutCount>;
  items: PayoutListItem[];
  paid: PaidPayout[];
  /** Paid, and not yet matched with the bank statement (160). */
  toMatch?: PaidPayout[] | null;
}
export interface PaperItem {
  key: string;
  label: string;
  owner: string | null;
  /** done, todo, failed. */
  status: string;
  detail: string | null;
  action: string | null;
  /** A condition of credit (action CONDITION): its id for 119 and 120, and the photo the agent sent. */
  conditionId?: number;
  evidence?: { documentId: number; name: string } | null;
}
export interface BranchPayout {
  applicationId: number;
  applicationNo: string;
  loanAmount: number;
  group: Named | null;
  center: Named | null;
  customer: { id: number; name: string; customerNo: string };
  agent: Named | null;
  status: { state: PayoutState | string; owner: string | null; text: string | null; netAmount: number | null; mode: string | null; utr: string | null; requestedAt: string | null; paidAt: string | null };
  papers: {
    items: PaperItem[];
    done: number;
    total: number;
    ready: boolean;
    payout: { netAmount: number; loanAmount: number; fees: number; instalment: number; instalments: number; frequency: string } | null;
    bankAccount: { maskedNumber: string | null; bankName: string | null; beneficiaryName: string | null; nameMatchScore: number | null } | null;
    insurance: { policyNo: string } | null;
  };
  payout: {
    id: number; attemptNo: number; status: string; netAmount: number; bank: string | null; account: string | null; utr: string | null; problem: string | null;
    rejectedBy?: string | Named | null;
    vendorStatus?: string | null;
    authorisedAt?: string | null;
    matchedBy?: string | Named | null;
    matchedAt?: string | null;
    /** What the first person wrote when the bank and the record differ (158); the second one confirms it (159). */
    settlement?: PayoutSettlement | null;
  } | null;
  trail: { step: string; by: string | null; at: string | null }[];
  ownHand: string | null;
  can: Partial<Record<'request' | 'insurance' | 'approve' | 'reject' | 'cancel' | 'refresh' | 'accept' | 'waive' | 'settle' | 'confirm' | 'match', boolean>>;
}
export interface PayoutSettlement {
  settlementId: number;
  /** Proposed, Confirmed. */
  status: string;
  outcome: 'PAID' | 'NOT_PAID' | string;
  reference: string | null;
  amount: number | null;
  valueDate: string | null;
  reason: string | null;
  proposedBy: Named | null;
  proposedAt: string | null;
  confirmedBy: Named | null;
  confirmedAt: string | null;
}
/** 158. */
export interface SettlePayoutBody {
  outcome: 'PAID' | 'NOT_PAID';
  /** PAID: the UTR of the statement; else the number of the bank's letter or ticket. */
  reference: string;
  reason: string;
  amount?: number;
  valueDate?: string;
}
/** 160. Read from the statement, never filled by the app. */
export interface MatchPayoutBody {
  bankUtr: string;
  amount: number;
  valueDate: string;
}
/** 113 to 117. */
export interface PayoutRequest {
  disbursementId: number;
  status: string;
  netAmount: number;
  utr: string | null;
  failureReason: string | null;
  settlement?: PayoutSettlement | null;
}

// --------------------------------------- 122 to 130: collections and cash ----
/** PAID, PART, DUE, ABSENT, NOT_PAID. */
export interface CollectionMember {
  loanId: number;
  loanNo: string;
  customerId: number;
  name: string;
  group: string | null;
  center: string | null;
  agent: string | null;
  due: number;
  paid: number;
  left: number;
  mode: string | null;
  present: boolean | null;
  overdue: number;
  daysLate: number;
  missedBefore: number;
  /** With `state` PAID and `due` 0: paid on an earlier day. */
  advance?: number;
  state: string;
}
export interface MembersQuery {
  centerId?: number;
  groupId?: number;
  agentId?: number;
  missed?: boolean;
}
export interface CollectionMembers extends MoneySum {
  center?: { id: number; code: string | null; name: string; time: string | null; meeting: string; agent: Named | null } | null;
  groups: (GroupMoney & { members: CollectionMember[] })[];
}
export interface WeekReceipt {
  id: number;
  receiptNo: string;
  amount: number;
  mode: string;
  reference: string | null;
  collectedAt: string;
  collectedBy: Named | null;
  /** PENDING, CHECKED, APPROVED. */
  status: string;
  checkedBy: Named | null;
}
export interface WeekGroup {
  groupId: number;
  name: string;
  center: string | null;
  noChecker: boolean;
  expected: number;
  received: number;
  approved: number;
  overdue: number;
  notPaid: number;
  toCheck: PayoutCount;
  toApprove: PayoutCount;
  /** Filled: "Mark as checked" with these ids, as they are. */
  checkIds: number[];
  /** Filled: "Approve" with these ids, as they are. */
  approveIds: number[];
  /** short above 0: the agent has not handed the cash in, no check yet. */
  cash: { officer: Named; needed: number; counted: number; short: number; toVerify: number }[];
  members: { loanId: number; loanNo: string; customerId: number; name: string; expected: number; received: number; overdue: number; dueNow: number; receipts: WeekReceipt[]; status: string }[];
}
export interface CollectionWeek {
  week: { from: string; to: string };
  totals: { expected: number; received: number; approved: number; toCheck: number; toApprove: number };
  groups: WeekGroup[];
}
export interface WeekStepBody {
  groupId: number;
  step: 'CHECK' | 'APPROVE';
  receiptIds: number[];
}
export interface BranchDeposit {
  id: number;
  depositNo: string;
  amount: number;
  cashBefore: number;
  left: number;
  reason: string | null;
  denominations: Record<string, number> | null;
  to: 'CASHIER' | 'BANK';
  receivedBy: Named | null;
  reference: string | null;
  hasSlip: boolean;
  officer: Named;
  depositedAt: string;
  /** PENDING, VERIFIED, REJECTED. */
  status: string;
  checkedBy: string | null;
  checkedAt: string | null;
  note: string | null;
  stillWithAgent?: number;
  canCheck?: boolean;
}
export interface BranchCash {
  limit: number;
  withAgents: number;
  toVerify: number;
  verifiedToday: number;
  agents: { id: number; name: string; cashInHand: number; fromEarlierDays: number; waiting: number }[];
  waiting: BranchDeposit[];
  recent: BranchDeposit[];
}
export interface AutopayDebit {
  id: number;
  /** SENT, PAID, FAILED. */
  status: string;
  amount: number;
  reason: string | null;
  sentAt: string | null;
  outcome?: string;
  /** No clear answer of the bank in time: somebody else settles it from the statement (161). */
  late?: boolean;
  sentById?: number | null;
}
/** A debit without a clear answer (`toSettle` of 128). */
export interface AutopayToSettle extends AutopayDebit {
  loanId?: number;
  loanNo?: string | null;
  name?: string | null;
  group?: string | null;
  center?: string | null;
}
/** 161. TAKEN: the money came; NOT_TAKEN: it did not; RETURNED: sent back to the customer. */
export interface SettleAutopayBody {
  outcome: 'TAKEN' | 'NOT_TAKEN' | 'RETURNED';
  utr?: string;
  amount?: number;
  note?: string;
}
export interface AutopayItem {
  loanId: number;
  loanNo: string;
  name: string;
  group: string | null;
  center: string | null;
  due: number;
  amount: number;
  canSend: boolean;
  /** Why it cannot be sent. */
  why: string | null;
  debit: AutopayDebit | null;
}
export interface BranchAutopay {
  today: string;
  items: AutopayItem[];
  toSettle?: AutopayToSettle[] | null;
}

// ------------------------------------------ 131 to 138: files, business, team ----
export interface FileItem {
  customerId: number;
  customerNo: string;
  name: string;
  step: string;
  pending: string;
  days: number;
  amount: number | null;
  agent: Named | null;
  group: string | null;
  center: string | null;
  sentBack: boolean;
}
export interface BranchFiles {
  /** A file that stood still for more days than this is old. */
  oldDays: number;
  total: number;
  steps: FileStep[];
  items: FileItem[];
}
export interface BranchBusiness extends MonthFigures {
  today: Figures;
  trend: { month: string; amount: number; loans: number }[];
  schemes: { name: string; amount: number; loans: number }[];
  agents: { id: number; name: string; paidOut: number; loans: number; customers: number; approved: number }[];
}
export interface TeamPerson {
  id: number;
  name: string;
  code: string | null;
  role: string | null;
  mobile: string | null;
  branch?: string | null;
  /** Sells group loans: a field agent. */
  sells: boolean;
  blocked: boolean;
  /** null: this person may not see the money. */
  today?: AgentMoney | null;
  cashInHand?: number | null;
  cashFromEarlier?: number | null;
  pendingFiles?: number;
  oldFiles?: number;
  month?: { paidOut: number; loans: number; customers: number };
}
export interface BranchTeam {
  missing: string[];
  agents: TeamPerson[];
  staff: TeamPerson[];
}
export interface TeamMember extends TeamPerson {
  centers?: CenterMoney[];
  files?: FileItem[];
  products?: { id: number; name: string; chosen: boolean }[];
  /** Products of other loan types: sent back with the chosen ones, or they are taken away. */
  otherProducts?: { id: number }[];
  /** 135: who they are in the office. */
  office?: { designation?: string | null; department?: string | null; reportsTo?: string | Named | null; email?: string | null; joinedOn?: string | null; lastLoginAt?: string | null } | null;
  can: Partial<Record<'products' | 'handOver' | 'block', boolean>>;
}
export interface OpenWork {
  customers: number;
  applications: number;
  centers: number;
  fieldVisits: number;
}

// ------------------------------------------------ 139 to 144: staff KYC ----
export interface StaffKycStep {
  id: number;
  task_name: string;
  /** Upload, Approval. */
  task_kind: string;
  step_order: number;
  status: string;
  acted_by_name: string | null;
  acted_at: string | null;
  approvers?: { id: number; name: string; roleName: string | null }[];
}
export interface StaffKyc {
  employee: { id: number; name: string; code: string | null; role: string | null; branch: string | null; mobile: string | null };
  /** The open step is this person's. */
  mine: boolean;
  kycStatus: string;
  rejectionReason: string | null;
  steps: StaffKycStep[];
  currentStep: StaffKycStep | null;
}
export interface StaffDocument {
  id: number;
  doc_type: string;
  file_name: string;
  mime_type: string;
  uploaded_by_name: string | null;
  uploaded_at: string;
}

// ------------------------------------------------- 146 to 152: leads ----
export type LeadStage = 'NEW' | 'TALKED' | 'INTERESTED' | 'GIVEN' | 'CUSTOMER' | 'CLOSED';
export interface LeadLists {
  sources: string[];
  purposes: string[];
  outcomes: Record<'CALL' | 'VISIT', string[]>;
  reasons: string[];
  amount: { min: number; max: number };
}
export interface Lead {
  id: number;
  name: string;
  mobile: string;
  village: string;
  amount: number;
  purpose: string;
  source: string;
  toldBy: string | null;
  stage: LeadStage | string;
  reason: string | null;
  nextCallAt: string | null;
  /** MISSED, TODAY, COMING; null when no call is planned. */
  when: string | null;
  addedAt: string;
  addedBy: Named | null;
  agent: Named | null;
  customerId: number | null;
  mine?: boolean;
}
export interface LeadFile extends Lead {
  lists: LeadLists;
  /** Whom the lead can be given to. */
  agents: { id: number; name: string; mobile?: string | null }[];
  events: { id: number; kind: string; outcome: string; note: string | null; at: string; by: string | null }[];
}
export interface Leads {
  items: Lead[];
  lists: LeadLists;
  stages: { stage: string; count: number }[];
  summary: LeadSummary;
}
export interface LeadBody {
  name?: string;
  mobile?: string;
  village?: string;
  amount?: number;
  purpose?: string;
  source?: string;
  toldBy?: string;
  nextCallAt?: string;
  agreed?: boolean;
}
export interface LeadLogBody {
  kind: 'CALL' | 'VISIT';
  outcome: string;
  nextCallAt?: string;
  reason?: string;
  note?: string;
}

// ----------------------------------------------------- 153: products ----
export interface Product {
  id: number;
  code: string;
  productName: string;
  /** Only JLG is shown. */
  loanType: string;
  minAmount: number;
  maxAmount: number;
  minTenure: number;
  maxTenure: number;
  roiFrom: number;
  roiTo: number;
  loanPurposes?: string[];
  interestMethod?: string | null;
  tenures?: number[] | null;
  frequencies?: string[] | null;
  /** The most a customer may take, by loan number: first, second, third; the last one for all after it. */
  cycleLimits?: number[] | null;
}

// ------------------------------------- 154 to 156, 163 to 165: registers ----
export type ApplicationStatus = 'all' | 'draft' | 'submitted' | 'sentBack' | 'sanctioned' | 'disbursed' | 'rejected' | 'cancelled';
export interface ApplicationsQuery {
  status?: ApplicationStatus;
  q?: string;
  limit?: number;
  before?: number;
}
/** 154. A card as in the customer list (4), with its officer. */
export interface BranchApplication {
  /** The customer. */
  id: number;
  customerNo: string | null;
  name: string;
  mobile: string | null;
  chip: { label: string; tone: 'neutral' | 'info' | 'success' | 'warning' | 'danger'; icon?: string; dashed?: boolean };
  step: number;
  totalSteps: number;
  stage: string;
  amount: number | null;
  product: string | null;
  date: string | null;
  group: { id: number; name: string } | null;
  center: Named | null;
  application: { id: number; applicationNo: string | null; status: string } | null;
  loanAccountId: number | null;
  officer: Named | null;
}
export interface BranchApplications {
  items: BranchApplication[];
  total: number;
  counts: Partial<Record<ApplicationStatus, number>>;
  nextCursor: number | null;
}
export type CreditStatus = 'waiting' | 'sentBack' | 'sanctioned' | 'rejected';
/** 155. */
export interface CreditLoan {
  id: number;
  applicationNo: string;
  status: string;
  customer: { id: number; name: string; customerNo: string };
  product: string | null;
  amount: number;
  tenureMonths: number;
  frequency: string | null;
  sanctionedAmount: number | null;
  score: number | null;
  /** Names; only `group` is { id, name, code }. Both forms are read. */
  officer: string | Named | null;
  center: string | Named | null;
  group: string | Named | null;
  at: string | null;
}
/** 156. */
export interface BranchGroup {
  id: number;
  code: string | null;
  name: string;
  status: string;
  statusText: string;
  memberCount: number;
  center: { id: number; code: string | null; name: string } | null;
  officer: string | null;
  grt: { status: string; proposedFor: string | null; scheduledFor: string | null } | null;
}
/** 163. `difference` below 0: less cash than the receipts. */
export interface ClosedMeeting {
  centerId: number;
  center: string;
  date: string;
  closedAt: string | null;
  officer: Named | null;
  cashReceipts: number;
  cashCounted: number;
  difference: number;
  reason: string | null;
  due: number;
  collected: number;
  loans: number;
  paid: number;
  partial: number;
  notPaid: number;
  members: number;
  present: number;
  absent: number;
  byMode: { cash: number; upi: number; autopay: number };
}
/** 164. */
export interface Department {
  id: number;
  name: string;
  status: string;
  people: (TeamPerson & { designation?: string | null; status?: string | null; kycStatus?: string | null })[];
}
/** 165. A new person whose KYC waits for this one. */
export interface StaffKycWaiting {
  id: number;
  name: string;
  employee_code?: string | null;
  role_name?: string | null;
  branch_name?: string | null;
  /** `task_kind`: Upload or Approval; `created_at`: since when it waits. */
  currentStep?: { task_name?: string | null; task_kind?: string | null; step_order?: number | null; created_at?: string | null } | null;
  totalSteps?: number | null;
  /** Leave cover: in whose place. */
  onBehalfOfName?: string | null;
}

// ------------------------------------------- 166 to 168: leave cover ----
export interface LeaveCover {
  id: number;
  /** ACTIVE, LATER, ENDED, CANCELLED. */
  state: string;
  away: Named;
  standIn: Named;
  fromDate: string;
  toDate: string;
  reason: string | null;
  setBy: string | null;
  canCancel: boolean;
}
export interface LeaveCovers {
  today: string;
  canManage: boolean;
  items: LeaveCover[];
  away: { id: number; name: string; role: string | null }[];
  standIns: { id: number; name: string; role: string | null }[];
}
export interface LeaveCoverBody {
  fromUserId: number;
  toUserId: number;
  fromDate: string;
  toDate: string;
  reason?: string;
}

// ---------------------------------------- 169: a setup list of the panel ----
export interface SetupList {
  key: string;
  label: string;
  today?: string;
  total: number;
  items: { title: string; text: string | null; value: string | number | null; date: string | null }[];
}
