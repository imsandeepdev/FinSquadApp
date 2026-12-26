/** Overdue follow-up (73) and repeat loan (75, 76). */
import { ENDPOINTS } from '../../Config';
import { FollowupBody, FollowupResponse, RepeatOffer } from '../../TypeRequest/collect';
import { CustomerFile } from '../../TypeRequest/onboarding';
import { apiRequest } from '../common/apiRequest';

export const followupApi = {
  /** 73. The same body with the same clientRef never saves twice. */
  followup: (loanId: number, body: FollowupBody) => apiRequest<FollowupResponse>({ url: ENDPOINTS.LOAN_FOLLOWUPS(loanId), method: 'POST', body }),
  /** 75. */
  getRepeat: (loanId: number) => apiRequest<RepeatOffer>({ url: ENDPOINTS.LOAN_REPEAT(loanId) }),
  /** 76. A second tap gets the same application. */
  startRepeat: (loanId: number) => apiRequest<CustomerFile>({ url: ENDPOINTS.LOAN_REPEAT(loanId), method: 'POST' }),
};
