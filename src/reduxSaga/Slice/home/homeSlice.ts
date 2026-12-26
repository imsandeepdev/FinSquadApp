import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import { StatusMap } from '../../TypeRequest/common/apiTypes';
import { HomeData } from '../../TypeRequest/home/homeTypes';
import { apiAction, statusReducers } from '../common/apiStatus';
import { sessionCleared } from '../auth/authSlice';

export const homeRequests = {
  /** 74: the whole Home screen in one call; on open, on return to the tab and on refresh. */
  fetchHome: apiAction<void, HomeData>('home/fetchHome'),
};

export type HomeApiKey = keyof typeof homeRequests;

export interface HomeState {
  /** The last answer: kept when a refresh fails (offline), null before the first one. */
  data: HomeData | null;
  /** When it was read (ms). */
  loadedAt: number | null;
  status: StatusMap<HomeApiKey>;
}

const initialState: HomeState = { data: null, loadedAt: null, status: {} };

const homeSlice = createSlice({
  name: 'home',
  initialState,
  reducers: {
    ...statusReducers<HomeApiKey>(),
    homeLoaded(state, { payload }: PayloadAction<{ data: HomeData; at: number }>) {
      state.data = payload.data;
      state.loadedAt = payload.at;
    },
  },
  extraReducers: builder => {
    builder.addCase(sessionCleared, () => initialState);
  },
});

export const homeActions = homeSlice.actions;
export default homeSlice.reducer;
