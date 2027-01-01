/**
 * The branch's part of the app (BRANCH_APP_API.md, 30 Dec 2026): menu and phones 94 to 99, Home and approvals 100 to 103,
 * a loan at credit 104 to 108, the GRT 109 and 110, payouts 111 to 120, collections and cash 121 to 130, files, business and team
 * 131 to 138, staff KYC 139 to 144, audit 145, leads 146 to 152, products 153, registers 154 to 156 and 163 to 165, settling money
 * 157 to 162, leave cover 166 to 168, a setup list 169. Every function takes one argument: the saga calls it as it is.
 */
import { ENDPOINTS, UPLOAD_TIMEOUT_MS } from '../../Config';
import {
  ApplicationsQuery, BranchApplications, BranchGroup, ClosedMeeting, CreditLoan, CreditStatus, Department, LeaveCoverBody, LeaveCovers, MatchPayoutBody,
  SettleAutopayBody, SettlePayoutBody, SetupList, StaffKycWaiting,
  ActivityPage, Approvals, ApproveLoanBody, AutopayDebit, BranchAutopay, BranchBusiness, BranchCash, BranchCollections, BranchDeposit, BranchFiles, BranchHome,
  BranchLoan, BranchPayout, BranchPayouts, BranchTeam, CollectionMembers, CollectionWeek, GrtResultBody, GrtScheduleBody, LeadBody, LeadFile, LeadLogBody, Leads,
  LoanQuery, MembersQuery, Menu, OpenWork, PayoutRequest, Phone, PhoneStatus, Phones, Product, RejectLoanBody, ReviewDocumentBody, SendBackBody, StaffDocument,
  StaffKyc, TeamMember, WeekGroup, WeekStepBody,
} from '../../TypeRequest/branch';
import { ApiRequestConfig, DownloadedFile, UploadFile } from '../../TypeRequest/common/apiTypes';
import { LoanAccount } from '../../TypeRequest/collect';
import { Group } from '../../TypeRequest/group/groupTypes';
import { apiRequest, fileForm } from '../common/apiRequest';

type Transport = <T>(config: ApiRequestConfig) => Promise<T>;
let transport: Transport = apiRequest;
/** The tests answer the branch APIs from the document's shapes (`__tests__/helpers/branchAnswers`); null = the server again. */
export const setBranchTransport = (other: Transport | null) => {
  transport = other ?? apiRequest;
};
const get = <T>(url: string, params?: ApiRequestConfig['params']) => transport<T>({ url, params });
const send = <T>(url: string, body: unknown = {}, method: ApiRequestConfig['method'] = 'POST') => transport<T>({ url, method, body });
type Page = { limit?: number; before?: number };

export const branchApi = {
  /** 94. */
  fetchMenu: () => get<Menu>(ENDPOINTS.MENU),
  /** 95. */
  fetchPhones: (status: PhoneStatus = 'Pending') => get<Phones>(ENDPOINTS.PHONES, { status }),
  /** 96. A no needs the reason: the person reads it. */
  decidePhone: ({ id, ...body }: { id: number; approve: boolean; reason?: string }) => send<Phone>(ENDPOINTS.PHONE_DECISION(id), body),
  /** 97. A lost phone: logged out at once. */
  removePhone: ({ id, reason }: { id: number; reason: string }) => send<unknown>(ENDPOINTS.PHONE_REMOVE(id), { reason }),
  /** 98. `until` left out: until it is allowed again. */
  blockLogin: ({ userId, ...body }: { userId: number; reason: string; until?: string }) => send<unknown>(ENDPOINTS.LOGIN_BLOCK(userId), body),
  /** 99. */
  unblockLogin: (userId: number) => send<unknown>(ENDPOINTS.LOGIN_UNBLOCK(userId)),

  /** 100. */
  fetchHome: () => get<BranchHome>(ENDPOINTS.BRANCH_HOME),
  /** 101. */
  fetchApprovals: () => get<Approvals>(ENDPOINTS.BRANCH_APPROVALS),
  /** 102. */
  fetchNews: (page: Page = {}) => get<ActivityPage>(ENDPOINTS.BRANCH_NEWS, page),
  /** 103. */
  readNews: (upTo: number) => send<{ upTo: number }>(ENDPOINTS.BRANCH_NEWS_READ, { upTo }),

  /** 104. With other terms it prices them: `quote` and `termErrors`. */
  fetchLoan: ({ id, ...terms }: LoanQuery) => get<BranchLoan>(ENDPOINTS.BRANCH_LOAN(id), terms),
  /** 105. */
  approveLoan: ({ id, ...body }: { id: number } & ApproveLoanBody) => send<BranchLoan>(ENDPOINTS.BRANCH_LOAN_APPROVE(id), body),
  /** 106. */
  sendLoanBack: ({ id, ...body }: { id: number } & SendBackBody) => send<unknown>(ENDPOINTS.BRANCH_LOAN_SEND_BACK(id), body),
  /** 107. */
  rejectLoan: ({ id, ...body }: { id: number } & RejectLoanBody) => send<unknown>(ENDPOINTS.BRANCH_LOAN_REJECT(id), body),
  /** 108. */
  reviewDocument: ({ id, docId, ...body }: { id: number; docId: number } & ReviewDocumentBody) => send<unknown>(ENDPOINTS.BRANCH_LOAN_DOCUMENT(id, docId), body),

  /** 29. The group's file with `grtChecklist`. */
  fetchGroup: (groupId: number) => get<Group>(ENDPOINTS.GROUP(groupId)),
  /** 109. */
  scheduleGrt: ({ groupId, ...body }: { groupId: number } & GrtScheduleBody) => send<Group>(ENDPOINTS.GROUP_GRT_SCHEDULE(groupId), body),
  /** 110. `status` Active = passed. */
  saveGrt: ({ groupId, ...body }: { groupId: number } & GrtResultBody) => send<Group>(ENDPOINTS.GROUP_GRT(groupId), body),

  /** 111. */
  fetchPayouts: () => get<BranchPayouts>(ENDPOINTS.BRANCH_PAYOUTS),
  /** 112. */
  fetchPayout: (id: number) => get<BranchPayout>(ENDPOINTS.BRANCH_PAYOUT(id)),
  /** 113. No money goes yet. */
  requestPayout: (id: number) => send<PayoutRequest>(ENDPOINTS.BRANCH_PAYOUT_REQUEST(id)),
  /** 114. Real money: asked once more on the screen, sent once. */
  approvePayout: (requestId: number) => send<PayoutRequest>(ENDPOINTS.PAYOUT_REQUEST(requestId, 'approve')),
  /** 115. */
  rejectPayout: ({ requestId, reason }: { requestId: number; reason: string }) => send<PayoutRequest>(ENDPOINTS.PAYOUT_REQUEST(requestId, 'reject'), { reason }),
  /** 116. */
  cancelPayout: (requestId: number) => send<PayoutRequest>(ENDPOINTS.PAYOUT_REQUEST(requestId, 'cancel')),
  /** 117. */
  refreshPayout: (requestId: number) => send<PayoutRequest>(ENDPOINTS.PAYOUT_REQUEST(requestId, 'refresh')),
  /** 118. */
  saveInsurance: ({ id, policyNo }: { id: number; policyNo: string }) => send<unknown>(ENDPOINTS.BRANCH_PAYOUT_INSURANCE(id), { policyNo }, 'PUT'),
  /** 119. */
  conditionFile: ({ id, conditionId }: { id: number; conditionId: number }) => transport<DownloadedFile>({ url: ENDPOINTS.BRANCH_CONDITION_FILE(id, conditionId), file: true }),
  /** 120. */
  acceptCondition: ({ id, conditionId, ...body }: { id: number; conditionId: number; note: string; evidenceDocumentId?: number }) => send<unknown>(ENDPOINTS.BRANCH_CONDITION_ACCEPT(id, conditionId), body),
  /** 157. Credit lets a condition go; `id` is the application. */
  waiveCondition: ({ id, conditionId, reason }: { id: number; conditionId: number; reason: string }) => send<unknown>(ENDPOINTS.BRANCH_CONDITION_WAIVE(id, conditionId), { reason }),
  /** 158. The bank and the record differ: the first person writes what happened. */
  settlePayout: ({ requestId, ...body }: { requestId: number } & SettlePayoutBody) => send<PayoutRequest>(ENDPOINTS.PAYOUT_REQUEST(requestId, 'settlement'), body),
  /** 159. The second person confirms it. */
  confirmSettlement: ({ requestId, settlementId }: { requestId: number; settlementId: number }) => send<PayoutRequest>(ENDPOINTS.PAYOUT_REQUEST(requestId, 'settlement/confirm'), { settlementId }),
  /** 160. A paid payout against the bank statement. */
  matchPayout: ({ requestId, ...body }: { requestId: number } & MatchPayoutBody) => send<PayoutRequest>(ENDPOINTS.PAYOUT_REQUEST(requestId, 'match'), body),

  /** 121. */
  fetchCollections: () => get<BranchCollections>(ENDPOINTS.BRANCH_COLLECTIONS),
  /** 122. */
  fetchMembers: (query: MembersQuery) => get<CollectionMembers>(ENDPOINTS.BRANCH_MEMBERS, { ...query }),
  /** 123. */
  fetchWeek: () => get<CollectionWeek>(ENDPOINTS.BRANCH_WEEK),
  /** 124. The ids of 123, as they are. */
  saveWeekStep: (body: WeekStepBody) => send<{ group: WeekGroup; repeated: boolean }>(ENDPOINTS.BRANCH_WEEK, body),
  /** 125. */
  fetchCash: () => get<BranchCash>(ENDPOINTS.BRANCH_CASH),
  /** 126. */
  fetchDeposit: (depositId: number) => get<BranchDeposit>(ENDPOINTS.BRANCH_DEPOSIT(depositId)),
  /** 127. A no needs the note. */
  checkDeposit: ({ depositId, ...body }: { depositId: number; ok: boolean; note?: string }) => send<BranchDeposit>(ENDPOINTS.BRANCH_DEPOSIT_CHECK(depositId), body),
  /** 128. */
  fetchAutopay: () => get<BranchAutopay>(ENDPOINTS.BRANCH_AUTOPAY),
  /** 129. The amount the screen showed. */
  sendAutopay: ({ loanId, amount }: { loanId: number; amount: number }) => send<AutopayDebit>(ENDPOINTS.BRANCH_AUTOPAY_SEND(loanId), { amount }),
  /** 130. */
  refreshAutopay: (debitId: number) => send<AutopayDebit>(ENDPOINTS.BRANCH_AUTOPAY_REFRESH(debitId)),
  /** 161. A debit without a clear answer, from the statement. */
  settleAutopay: ({ debitId, ...body }: { debitId: number } & SettleAutopayBody) => send<AutopayDebit>(ENDPOINTS.BRANCH_AUTOPAY_SETTLE(debitId), body),
  /** 162. The last receipt of a loan is taken back; the answer is the loan (60). */
  reverseReceipt: ({ receiptId, reason }: { receiptId: number; reason: string }) => send<LoanAccount>(ENDPOINTS.BRANCH_RECEIPT_REVERSE(receiptId), { reason }),

  /** 131. */
  fetchFiles: (step?: string) => get<BranchFiles>(ENDPOINTS.BRANCH_FILES, { step }),
  /** 132. Once in 24 hours for a customer. */
  remindFile: (customerId: number) => send<unknown>(ENDPOINTS.BRANCH_FILE_REMIND(customerId)),
  /** 133. */
  fetchBusiness: () => get<BranchBusiness>(ENDPOINTS.BRANCH_BUSINESS),
  /** 134. */
  fetchTeam: () => get<BranchTeam>(ENDPOINTS.BRANCH_TEAM),
  /** 135. */
  fetchPerson: (userId: number) => get<TeamMember>(ENDPOINTS.BRANCH_PERSON(userId)),
  /** 136. The ticked ids and `otherProducts` of 135, or those are taken away. */
  saveProducts: ({ userId, productIds }: { userId: number; productIds: number[] }) => send<unknown>(ENDPOINTS.BRANCH_PERSON_PRODUCTS(userId), { productIds }, 'PUT'),
  /** 137. */
  fetchOpenWork: (userId: number) => get<OpenWork>(ENDPOINTS.BRANCH_OPEN_WORK(userId)),
  /** 138. */
  handOver: ({ userId, ...body }: { userId: number; toUserId: number; reason?: string }) => send<unknown>(ENDPOINTS.BRANCH_HAND_OVER(userId), body),

  /** 139. */
  fetchStaffKyc: (id: number) => get<StaffKyc>(ENDPOINTS.STAFF_KYC(id)),
  /** 140. */
  fetchStaffDocuments: (id: number) => get<{ items: StaffDocument[] }>(ENDPOINTS.STAFF_KYC_DOCUMENTS(id)),
  /** 141. The upload completes the step. */
  uploadStaffDocument: ({ id, docType, file }: { id: number; docType: string; file: UploadFile }) =>
    transport<StaffDocument>({ url: ENDPOINTS.STAFF_KYC_DOCUMENTS(id), method: 'POST', body: fileForm(file, { docType }), timeoutMs: UPLOAD_TIMEOUT_MS }),
  /** 142. */
  staffDocumentFile: ({ id, docId }: { id: number; docId: number }) => transport<DownloadedFile>({ url: ENDPOINTS.STAFF_KYC_FILE(id, docId), file: true }),
  /** 143. */
  approveStaffKyc: (id: number) => send<unknown>(ENDPOINTS.STAFF_KYC_STEP(id, 'approve')),
  /** 144. */
  rejectStaffKyc: ({ id, reason }: { id: number; reason: string }) => send<unknown>(ENDPOINTS.STAFF_KYC_STEP(id, 'reject'), { reason }),
  /** 145. */
  fetchAudit: (page: Page = {}) => get<ActivityPage>(ENDPOINTS.BRANCH_AUDIT, page),
  /** 153. */
  fetchProducts: () => get<{ items: Product[] }>(ENDPOINTS.PRODUCTS),

  /** 146. */
  fetchLeads: () => get<Leads>(ENDPOINTS.LEADS),
  /** 147. */
  addLead: (body: LeadBody) => send<LeadFile>(ENDPOINTS.LEADS, body),
  /** 148. */
  fetchLead: (leadId: number) => get<LeadFile>(ENDPOINTS.LEAD(leadId)),
  /** 149. Only what changed. */
  changeLead: ({ leadId, ...body }: { leadId: number } & LeadBody) => send<LeadFile>(ENDPOINTS.LEAD(leadId), body, 'PATCH'),
  /** 150. The server moves the stage. */
  logLead: ({ leadId, ...body }: { leadId: number } & LeadLogBody) => send<LeadFile>(ENDPOINTS.LEAD_STEP(leadId, 'log'), body),
  /** 151. */
  giveLead: ({ leadId, agentId }: { leadId: number; agentId: number }) => send<LeadFile>(ENDPOINTS.LEAD_STEP(leadId, 'give'), { agentId }),
  /** 152. */
  reopenLead: ({ leadId, nextCallAt }: { leadId: number; nextCallAt: string }) => send<LeadFile>(ENDPOINTS.LEAD_STEP(leadId, 'reopen'), { nextCallAt }),

  /** 154. */
  fetchApplications: (query: ApplicationsQuery = {}) => get<BranchApplications>(ENDPOINTS.BRANCH_APPLICATIONS, { ...query }),
  /** 155. Left out: those that wait. */
  fetchCredit: (status?: CreditStatus) => get<{ items: CreditLoan[] }>(ENDPOINTS.BRANCH_CREDIT, { status }),
  /** 156. `status` as "GRT requested,GRT scheduled"; left out: all. */
  fetchGroups: (status?: string) => get<{ items: BranchGroup[] }>(ENDPOINTS.BRANCH_GROUPS, { status }),
  /** 163. */
  fetchMeetings: () => get<{ items: ClosedMeeting[] }>(ENDPOINTS.BRANCH_MEETINGS),
  /** 164. */
  fetchDepartments: () => get<{ total: number; items: Department[] }>(ENDPOINTS.BRANCH_DEPARTMENTS),
  /** 165. */
  fetchStaffKycs: () => get<{ items: StaffKycWaiting[] }>(ENDPOINTS.STAFF_KYCS),
  /** 166. */
  fetchLeaveCovers: () => get<LeaveCovers>(ENDPOINTS.LEAVE_COVERS),
  /** 167. Only the staff KYC approvals go to the stand-in. */
  addLeaveCover: (body: LeaveCoverBody) => send<unknown>(ENDPOINTS.LEAVE_COVERS, body),
  /** 168. */
  cancelLeaveCover: (id: number) => send<unknown>(ENDPOINTS.LEAVE_COVER_CANCEL(id)),
  /** 169. One screen for every setup list of the menu (`list: true`). */
  fetchList: ({ key, q }: { key: string; q?: string }) => get<SetupList>(ENDPOINTS.BRANCH_LIST(key), { q }),
};
export type BranchApiKey = keyof typeof branchApi;
