import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import { StatusMap } from '../../TypeRequest/common/apiTypes';
import { HomeData, NotificationList } from '../../TypeRequest/home/homeTypes';
import { apiAction, statusReducers } from '../common/apiStatus';
import { sessionCleared } from '../auth/authSlice';

export const homeRequests = {
  /** 74: the whole Home screen in one call; on open, on return to the tab and on refresh. */
  fetchHome: apiAction<void, HomeData>('home/fetchHome'),
  /** 77: the bell's list. */
  fetchNotifications: apiAction<void, NotificationList>('home/fetchNotifications'),
  /** 78: read up to this id (the largest of the list shown). */
  readNotifications: apiAction<number, { upTo: number }>('home/readNotifications'),
};

export type HomeApiKey = keyof typeof homeRequests;

export interface HomeState {
  /** The last answer: kept when a refresh fails (offline), null before the first one. */
  data: HomeData | null;
  /** When it was read (ms). */
  loadedAt: number | null;
  /** The list as it was read: its red dots stay while it is on screen. */
  notifications: NotificationList | null;
  status: StatusMap<HomeApiKey>;
}

const initialState: HomeState = { data: null, loadedAt: null, notifications: null, status: {} };

const homeSlice = createSlice({
  name: 'home',
  initialState,
  reducers: {
    ...statusReducers<HomeApiKey>(),
    homeLoaded(state, { payload }: PayloadAction<{ data: HomeData; at: number }>) {
      state.data = payload.data;
      state.loadedAt = payload.at;
    },
    notificationsLoaded(state, { payload }: PayloadAction<NotificationList>) {
      state.notifications = payload;
    },
    /** After 78: the bell on Home is empty at once; the next 74 brings what came in meanwhile. */
    unreadCounted(state, { payload }: PayloadAction<number>) {
      if (state.data) state.data.notifications = { unread: payload };
    },
  },
  extraReducers: builder => {
    builder.addCase(sessionCleared, () => initialState);
  },
});

export const homeActions = homeSlice.actions;
export default homeSlice.reducer;
