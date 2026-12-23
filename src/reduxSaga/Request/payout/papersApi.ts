/** Payout · the checklist: bank account, repayment mode, agreement, Autopay, refresh, conditions (47 to 55). */
import { ENDPOINTS, UPLOAD_TIMEOUT_MS } from '../../Config';
import { UploadFile } from '../../TypeRequest/common/apiTypes';
import { BankAccountBody, BankAccountResponse, MandateBody, PayoutPapers, RepaymentModeCode } from '../../TypeRequest/payout';
import { apiRequest, fileForm } from '../common/apiRequest';
import { Spot, post } from './common';

export const papersApi = {
  /** 47. 48 to 55 answer the same checklist. */
  getPapers: (id: number) => apiRequest<PayoutPapers>({ url: ENDPOINTS.PRE_DISBURSEMENT(id) }),
  /** 48. Checked with ₹1; 200 also when it failed. */
  addBankAccount: (id: number, body: BankAccountBody) => post<BankAccountResponse>(ENDPOINTS.BANK_ACCOUNTS(id), body),
  /** 49. */
  setRepaymentMode: (id: number, mode: RepaymentModeCode) =>
    apiRequest<PayoutPapers>({ url: ENDPOINTS.REPAYMENT_MODE(id), method: 'PUT', body: { mode } }),
  /** 50. */
  sendAgreement: (id: number) => post<PayoutPapers>(ENDPOINTS.AGREEMENT(id)),
  /** 51. */
  resendAgreement: (id: number) => post<PayoutPapers>(ENDPOINTS.AGREEMENT_RESEND(id)),
  /** 52. */
  startMandate: (id: number, body: MandateBody) => post<PayoutPapers>(ENDPOINTS.MANDATE(id), body),
  /** 53. */
  resendMandate: (id: number) => post<PayoutPapers>(ENDPOINTS.MANDATE_RESEND(id)),
  /** 54. Asks the eSign and Autopay services what happened since. */
  refreshPapers: (id: number) => post<PayoutPapers>(ENDPOINTS.PRE_DISBURSEMENT_REFRESH(id)),
  /** 55. */
  sendConditionPhoto: (id: number, conditionId: number, file: UploadFile, spot: Spot) =>
    apiRequest<PayoutPapers>({
      url: ENDPOINTS.CONDITION_EVIDENCE(id, conditionId),
      method: 'POST',
      body: fileForm(file, { ...spot }),
      timeoutMs: UPLOAD_TIMEOUT_MS,
    }),
};
