/** Loan · loan application (19, 20). */
import { ENDPOINTS } from '../../Config';
import { ApplicationBody, ApplicationSaveResponse, ApplicationView } from '../../TypeRequest/loan';
import { apiRequest } from '../common/apiRequest';

export const applicationApi = {
  /** 19. Schemes with their eligible amount, the saved form and quote. */
  getApplication: (id: number) => apiRequest<ApplicationView>({ url: ENDPOINTS.APPLICATION(id) }),
  /** 20. The customer file with the priced quote and flags. */
  saveApplication: (id: number, body: ApplicationBody) =>
    apiRequest<ApplicationSaveResponse>({ url: ENDPOINTS.APPLICATION(id), method: 'PUT', body }),
};
