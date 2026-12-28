import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import { StatusMap } from '../../TypeRequest/common/apiTypes';
import {
  AttendanceBody, Cash, CloseMeetingBody, Collections, CollectionsQuery, DepositBody, DepositForm, DepositResponse, FollowupBody, FollowupForm,
  FollowupResponse, LoanAccount, Meeting, MeetingHistory, Meetings, OwnReceipts, PaymentBody, PaymentForm, PaymentResponse, PayoffForm, PayoffQuote, ReceiptsQuery, RepeatOffer,
} from '../../TypeRequest/collect';
import { CustomerFile } from '../../TypeRequest/onboarding';
import { apiAction, statusReducers } from '../common/apiStatus';
import { sessionCleared } from '../auth/authSlice';

export const collectRequests = {
  /** 59. */
  fetchCollections: apiAction<CollectionsQuery, Collections>('collect/fetchCollections'),
  /** 60, with the payment of this loan that has no answer yet. */
  fetchLoan: apiAction<number, LoanAccount>('collect/fetchLoan'),
  /** 61. A new payment. */
  pay: apiAction<{ loanId: number; form: PaymentForm }, PaymentResponse>('collect/pay'),
  /** 61 again, with the body and clientRef kept on the phone. */
  checkPayment: apiAction<number, PaymentResponse>('collect/checkPayment'),
  /** "I will check the payments first": forget the kept payment and read the loan again. */
  dropPayment: apiAction<number, LoanAccount>('collect/dropPayment'),
  /** 64, with the deposit that has no answer yet. */
  fetchCash: apiAction<void, Cash>('collect/fetchCash'),
  /** 65. A new deposit. */
  deposit: apiAction<DepositForm, DepositResponse>('collect/deposit'),
  /** 65 again, with what is kept on the phone. */
  checkDeposit: apiAction<void, DepositResponse>('collect/checkDeposit'),
  dropDeposit: apiAction<void, Cash>('collect/dropDeposit'),
  /** 67. Today's pay-off amount of the open loan. */
  fetchPayoff: apiAction<number, PayoffQuote>('collect/fetchPayoff'),
  /** 68. Kept on the phone like a payment; "Check the last payment" sends it again to 68. */
  payoff: apiAction<{ loanId: number; form: PayoffForm }, PaymentResponse>('collect/payoff'),
  /** 69. */
  fetchMeetings: apiAction<void, Meetings>('collect/fetchMeetings'),
  /** 70. */
  fetchMeeting: apiAction<number, Meeting>('collect/fetchMeeting'),
  /** 88. Past meetings of one center. */
  fetchMeetingHistory: apiAction<number, MeetingHistory>('collect/fetchMeetingHistory'),
  /** 87. The officer's receipts of a day, or all that wait. */
  fetchReceipts: apiAction<ReceiptsQuery, OwnReceipts>('collect/fetchReceipts'),
  /** 71. */
  markAttendance: apiAction<{ centerId: number; body: AttendanceBody }, Meeting>('collect/markAttendance'),
  /** 72. Cannot be undone. */
  closeMeeting: apiAction<{ centerId: number; body: CloseMeetingBody }, Meeting>('collect/closeMeeting'),
  /** 73. A new call or visit; kept on the phone until a definite answer, like a payment. */
  followup: apiAction<{ loanId: number; form: FollowupForm }, FollowupResponse>('collect/followup'),
  /** 73 again, with the body and clientRef kept on the phone. */
  checkFollowup: apiAction<number, FollowupResponse>('collect/checkFollowup'),
  /** 75. */
  fetchRepeat: apiAction<number, RepeatOffer>('collect/fetchRepeat'),
  /** 76. The answer is the customer file (also put in onboarding.file). */
  startRepeat: apiAction<number, CustomerFile>('collect/startRepeat'),
};

export type CollectApiKey = keyof typeof collectRequests;

export interface CollectState {
  collections: Collections | null;
  /** The loan on screen: an answer of another one that comes late is not shown. */
  loanId: number | null;
  loan: LoanAccount | null;
  /** A payment of `loan` sent without an answer: no new one may be taken before this one is settled. */
  pendingPayment: PaymentBody | null;
  cash: Cash | null;
  pendingDeposit: DepositBody | null;
  /** 67 of the open loan. */
  payoff: PayoffQuote | null;
  meetings: Meetings | null;
  /** The meeting on screen: an answer of another center that comes late is not shown. */
  centerId: number | null;
  meeting: Meeting | null;
  /** A call or visit of `loan` sent without an answer: the form stays locked until it is settled. */
  pendingFollowup: FollowupBody | null;
  /** 75 of the loan asked last. */
  repeat: RepeatOffer | null;
  /** 87 as asked last (a day, or the waiting ones). */
  receipts: OwnReceipts | null;
  /** 88 of the center asked last. */
  history: MeetingHistory | null;
  status: StatusMap<CollectApiKey>;
}

const initialState: CollectState = {
  collections: null, loanId: null, loan: null, pendingPayment: null, cash: null, pendingDeposit: null, payoff: null, meetings: null, centerId: null, meeting: null,
  pendingFollowup: null, repeat: null, receipts: null, history: null, status: {},
};

const collectSlice = createSlice({
  name: 'collect',
  initialState,
  reducers: {
    ...statusReducers<CollectApiKey>(),
    collectionsLoaded(state, { payload }: PayloadAction<Collections>) {
      state.collections = payload;
    },
    loanLoaded(state, { payload }: PayloadAction<LoanAccount>) {
      if (payload.loanId === state.loanId) state.loan = payload;
    },
    /** Another loan opens: the last one must not show under its name. */
    loanOpened(state, { payload }: PayloadAction<number>) {
      if (state.loanId === payload) return;
      Object.assign(state, { loanId: payload, loan: null, pendingPayment: null, payoff: null, pendingFollowup: null });
    },
    payoffLoaded(state, { payload }: PayloadAction<PayoffQuote | null>) {
      if (!payload || payload.loanId === state.loanId) state.payoff = payload;
    },
    meetingsLoaded(state, { payload }: PayloadAction<Meetings>) {
      state.meetings = payload;
    },
    meetingOpened(state, { payload }: PayloadAction<number>) {
      if (state.centerId === payload) return;
      Object.assign(state, { centerId: payload, meeting: null });
    },
    meetingLoaded(state, { payload }: PayloadAction<Meeting>) {
      if (payload.centerId === state.centerId) state.meeting = payload;
    },
    paymentPending(state, { payload }: PayloadAction<{ loanId: number; body: PaymentBody | null }>) {
      if (payload.loanId === state.loanId) state.pendingPayment = payload.body;
    },
    followupPending(state, { payload }: PayloadAction<{ loanId: number; body: FollowupBody | null }>) {
      if (payload.loanId === state.loanId) state.pendingFollowup = payload.body;
    },
    repeatLoaded(state, { payload }: PayloadAction<RepeatOffer>) {
      state.repeat = payload;
    },
    receiptsLoaded(state, { payload }: PayloadAction<OwnReceipts | null>) {
      state.receipts = payload;
    },
    historyLoaded(state, { payload }: PayloadAction<MeetingHistory | null>) {
      state.history = payload;
    },
    cashLoaded(state, { payload }: PayloadAction<Cash>) {
      state.cash = payload;
    },
    depositPending(state, { payload }: PayloadAction<DepositBody | null>) {
      state.pendingDeposit = payload;
    },
  },
  extraReducers: builder => {
    // The kept payment itself stays on the phone (Config: keepPending).
    builder.addCase(sessionCleared, () => initialState);
  },
});

export const collectActions = collectSlice.actions;
export default collectSlice.reducer;
