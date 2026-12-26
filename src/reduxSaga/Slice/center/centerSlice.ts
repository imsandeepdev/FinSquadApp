import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import { StatusMap } from '../../TypeRequest/common/apiTypes';
import { Center, CenterBody, CenterQuery, Village } from '../../TypeRequest/center/centerTypes';
import { CustomerFile } from '../../TypeRequest/onboarding';
import { apiAction, statusReducers } from '../common/apiStatus';
import { sessionCleared } from '../auth/authSlice';

/** Stage 4 · village center: 21 to 26. */
export const centerRequests = {
  /** 21. New center form. */
  fetchVillages: apiAction<void, Village[]>('center/fetchVillages'),
  /** 22. CENTER screen opens; optional search / status chip. */
  fetchCenters: apiAction<CenterQuery | void, Center[]>('center/fetchCenters'),
  /** 23. Create center (with GPS). */
  createCenter: apiAction<CenterBody, Center>('center/createCenter'),
  /** 24. One center, its groups, the next meeting. */
  fetchCenter: apiAction<number, Center>('center/fetchCenter'),
  /** 25. Change a center (its officer only). */
  updateCenter: apiAction<{ centerId: number; body: CenterBody }, Center>('center/updateCenter'),
  /** 26. Choose this center for the open customer's loan. */
  assignCenter: apiAction<number, CustomerFile>('center/assignCenter'),
};

export type CenterApiKey = keyof typeof centerRequests;

export interface CenterState {
  villages: Village[];
  centers: Center[];
  /** The center open on CENTER_DETAIL (24, 23, 25). */
  center: Center | null;
  status: StatusMap<CenterApiKey>;
}

const initialState: CenterState = { villages: [], centers: [], center: null, status: {} };

const centerSlice = createSlice({
  name: 'center',
  initialState,
  reducers: {
    ...statusReducers<CenterApiKey>(),
    villagesLoaded(state, { payload }: PayloadAction<Village[]>) {
      state.villages = payload;
    },
    centersLoaded(state, { payload }: PayloadAction<Center[]>) {
      state.centers = payload;
    },
    /** 23 / 24 / 25: the open center, also updated in the list. */
    centerLoaded(state, { payload }: PayloadAction<Center>) {
      state.center = payload;
      const i = state.centers.findIndex(c => c.id === payload.id);
      if (i >= 0) state.centers[i] = payload;
      else state.centers.unshift(payload);
    },
  },
  extraReducers: builder => {
    builder.addCase(sessionCleared, () => initialState);
  },
});

export const centerActions = centerSlice.actions;
export default centerSlice.reducer;
