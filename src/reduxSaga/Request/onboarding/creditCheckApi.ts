/** Onboarding · credit check (16). */
import { ENDPOINTS } from '../../Config';
import { CreditCheckResponse } from '../../TypeRequest/onboarding';
import { apiRequest } from '../common/apiRequest';

export const creditCheckApi = {
  /** 16. No body. */
  creditCheck: (id: number) =>
    apiRequest<CreditCheckResponse>({ url: ENDPOINTS.CREDIT_CHECK(id), method: 'POST' }),
};
