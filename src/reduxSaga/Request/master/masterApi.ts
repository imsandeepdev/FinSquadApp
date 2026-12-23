/** Master data API calls: 3 lookups, 4 PIN check, 6 consent texts. */
import { CONSENT_PRODUCT, ENDPOINTS } from '../../Config';
import { ConsentTextsResponse, Lookups, Pincode } from '../../TypeRequest/master/masterTypes';
import { apiRequest } from '../common/apiRequest';

export const masterApi = {
  /** 3. Once after login; every dropdown comes from here. */
  lookups: () => apiRequest<Lookups>({ url: ENDPOINTS.LOOKUPS }),

  /** 4. When the PIN has 6 digits. 404 PINCODE_UNKNOWN when the PIN is not in the list. */
  pincode: (code: string) => apiRequest<Pincode>({ url: ENDPOINTS.PINCODE(code) }),

  /** 6. When CONSENT opens: the 4 consent texts and their versions. */
  consentTexts: (language: string) =>
    apiRequest<ConsentTextsResponse>({ url: ENDPOINTS.CONSENT_TEXTS, params: { for: CONSENT_PRODUCT, language } }),
};
