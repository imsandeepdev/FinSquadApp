/** Loan · household income (17, 18). */
import { ENDPOINTS } from '../../Config';
import { IncomeBody, IncomeSaveResponse, IncomeView } from '../../TypeRequest/loan';
import { apiRequest } from '../common/apiRequest';
import { baseVersion, orReadAgain, repeatSafe } from '../common/repeatSafe';

export const incomeApi = {
  /** 17. Saved assessment, bureau figures and result; income null until the first save. */
  getIncome: (id: number) => apiRequest<IncomeView>({ url: ENDPOINTS.INCOME(id) }),
  /** 18. Every save is a new version. A refusal still saves (200, income.result.eligible false). */
  saveIncome: (id: number, body: IncomeBody) =>
    repeatSafe(`income.${id}`, body, headers => apiRequest<IncomeSaveResponse>({ url: ENDPOINTS.INCOME(id), method: 'PUT', body, headers }), baseVersion(id, 'income'))
      .then(res => orReadAgain<IncomeSaveResponse>(res, customerId => apiRequest<IncomeSaveResponse>({ url: ENDPOINTS.CUSTOMER(customerId) }))),
};
