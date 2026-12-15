import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import { StatusMap } from '../TypeRequest';
import { ConsentText, ConsentTextsResponse, Lookups, Pincode } from '../TypeRequest/masterTypes';
import { apiAction, statusReducers } from './apiStatus';
import { sessionCleared } from './authSlice';

export const masterRequests = {
  /** 3. Once after login. */
  fetchLookups: apiAction<void, Lookups>('master/fetchLookups'),
  /** 4. PIN reached 6 digits. */
  checkPincode: apiAction<string, Pincode>('master/checkPincode'),
  /** 6. CONSENT screen opens. Optional product, default microfinance. */
  fetchConsentTexts: apiAction<string | void, ConsentTextsResponse>('master/fetchConsentTexts'),
};

export type MasterApiKey = keyof typeof masterRequests;

export interface MasterState {
  lookups: Lookups | null;
  /** Last PIN checked; null while typing or after PINCODE_UNKNOWN. */
  pincode: Pincode | null;
  consentTexts: ConsentText[];
  status: StatusMap<MasterApiKey>;
}

const initialState: MasterState = { lookups: null, pincode: null, consentTexts: [], status: {} };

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
    consentTextsLoaded(state, { payload }: PayloadAction<ConsentText[]>) {
      state.consentTexts = payload;
    },
  },
  extraReducers: builder => {
    builder.addCase(sessionCleared, () => initialState);
  },
});

export const masterActions = masterSlice.actions;
export default masterSlice.reducer;
