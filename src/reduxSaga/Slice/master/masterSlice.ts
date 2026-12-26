import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import { StatusMap } from '../../TypeRequest/common/apiTypes';
import { ConsentText, ConsentTextsResponse, Lookups, Pincode } from '../../TypeRequest/master/masterTypes';
import { apiAction, statusReducers } from '../common/apiStatus';
import { sessionCleared } from '../auth/authSlice';

export const masterRequests = {
  /** 3. Once after login. */
  fetchLookups: apiAction<void, Lookups>('master/fetchLookups'),
  /** 4. PIN reached 6 digits. */
  checkPincode: apiAction<string, Pincode>('master/checkPincode'),
  /** 6. CONSENT screen opens, or another language is chosen ("en" / "hi"); default the last one used. */
  fetchConsentTexts: apiAction<string | void, ConsentTextsResponse>('master/fetchConsentTexts'),
};

export type MasterApiKey = keyof typeof masterRequests;

export interface MasterState {
  lookups: Lookups | null;
  /** Last PIN checked; null while typing or after PINCODE_UNKNOWN. */
  pincode: Pincode | null;
  consentTexts: ConsentText[];
  /** Language of consentTexts: what 7 and 8 must send, as each language has its own versions. */
  consentLanguage: string;
  status: StatusMap<MasterApiKey>;
}

const initialState: MasterState = { lookups: null, pincode: null, consentTexts: [], consentLanguage: 'en', status: {} };

const masterSlice = createSlice({
  name: 'master',
  initialState,
  reducers: {
    ...statusReducers<MasterApiKey>(),
    lookupsLoaded(state, { payload }: PayloadAction<Lookups>) {
      state.lookups = payload;
    },
    pincodeLoaded(state, { payload }: PayloadAction<Pincode | null>) {
      state.pincode = payload;
    },
    consentTextsLoaded(state, { payload }: PayloadAction<{ items: ConsentText[]; language: string }>) {
      state.consentTexts = payload.items;
      state.consentLanguage = payload.language;
    },
  },
  extraReducers: builder => {
    builder.addCase(sessionCleared, () => initialState);
  },
});

export const masterActions = masterSlice.actions;
export default masterSlice.reducer;
