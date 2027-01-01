import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import { branchApi, BranchApiKey } from '../../Request/branch';
import { StatusMap } from '../../TypeRequest/common/apiTypes';
import { apiAction, statusReducers } from '../common/apiStatus';
import { sessionCleared } from '../auth/authSlice';

type Api = typeof branchApi;
type Answer<K extends BranchApiKey> = Awaited<ReturnType<Api[K]>>;
/** A function that can be called without its argument makes a request that can be made without a payload. */
type Argument<K extends BranchApiKey> = [] extends Parameters<Api[K]> ? Parameters<Api[K]>[0] | void : Parameters<Api[K]>[0];

/** One request for each API of the branch: `branchRequests.fetchHome()`, `branchRequests.approveLoan({ id, amount, tenureMonths }, { onSuccess })`. */
export const branchRequests = Object.fromEntries(
  (Object.keys(branchApi) as BranchApiKey[]).map(key => [key, apiAction(`branch/${key}`)]),
) as unknown as { [K in BranchApiKey]: ReturnType<typeof apiAction<Argument<K>, Answer<K>>> };

/**
 * Which answer is kept, and under which name. A read is kept as the screen last asked for it (one loan, one payout, one person):
 * the screen compares the id before it draws, so a late answer of another one is not shown. A save that answers with the same
 * file (a lead, a group, a loan) replaces it.
 */
export const KEPT = {
  fetchMenu: 'menu', fetchPhones: 'phones', fetchHome: 'home', fetchApprovals: 'approvals', fetchNews: 'news',
  fetchLoan: 'loan', approveLoan: 'loan', fetchGroup: 'group', scheduleGrt: 'group', saveGrt: 'group',
  fetchPayouts: 'payouts', fetchPayout: 'payout', fetchCollections: 'collections', fetchMembers: 'members', fetchWeek: 'week',
  fetchCash: 'cash', fetchDeposit: 'deposit', checkDeposit: 'deposit', fetchAutopay: 'autopay', fetchFiles: 'files', fetchBusiness: 'business',
  fetchTeam: 'team', fetchPerson: 'person', fetchOpenWork: 'openWork', fetchStaffKyc: 'staffKyc', fetchStaffDocuments: 'staffDocuments',
  fetchAudit: 'audit', fetchProducts: 'products', fetchLeads: 'leads', fetchLead: 'lead', addLead: 'lead', changeLead: 'lead', logLead: 'lead',
  giveLead: 'lead', reopenLead: 'lead',
  fetchApplications: 'applications', fetchCredit: 'credit', fetchGroups: 'groups', fetchMeetings: 'meetings', fetchDepartments: 'departments',
  fetchStaffKycs: 'staffKycs', fetchLeaveCovers: 'leaveCovers', fetchList: 'list',
} as const satisfies Partial<Record<BranchApiKey, string>>;

type KeptKey = keyof typeof KEPT;
type Name = (typeof KEPT)[KeptKey];
/** The answer kept under a name is the one of the read that fills it (`fetch...`). */
type Reads = { [K in KeptKey as K extends `fetch${string}` ? (typeof KEPT)[K] : never]: Answer<K> | null };

export interface BranchState extends Reads {
  status: StatusMap<BranchApiKey>;
}
const empty = Object.fromEntries(Object.values(KEPT).map(name => [name, null])) as Reads;
const initialState: BranchState = { ...empty, status: {} };

const branchSlice = createSlice({
  name: 'branch',
  initialState,
  reducers: {
    ...statusReducers<BranchApiKey>(),
    kept(state, { payload }: PayloadAction<{ name: Name; value: unknown }>) {
      (state as Record<string, unknown>)[payload.name] = payload.value;
    },
  },
  // Another person may log in on this phone: nothing of the last one stays.
  extraReducers: builder => {
    builder.addCase(sessionCleared, () => initialState);
  },
});

export const branchActions = branchSlice.actions;
export default branchSlice.reducer;
