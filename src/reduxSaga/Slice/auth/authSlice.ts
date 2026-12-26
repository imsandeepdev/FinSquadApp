import { createAction, createSlice, PayloadAction } from '@reduxjs/toolkit';
import { StatusMap } from '../../TypeRequest/common/apiTypes';
import {
  AgentUser, ChangePasswordBody, LoginCredentials, LoginResponse, MeResponse, PasswordChanged, RegisterFinish, RegisterFinishPayload,
  RegisterOtpPayload, RegisterOtpSent, RegisterStart, RegisterStartPayload, RegisterStatus,
} from '../../TypeRequest/auth/authTypes';
import { apiAction, statusReducers } from '../common/apiStatus';

export const authRequests = {
  /** 1. Login button. */
  login: apiAction<LoginCredentials, LoginResponse>('auth/login'),
  /** First login only, after login answered passwordChangeRequired. */
  changePassword: apiAction<ChangePasswordBody, LoginResponse>('auth/changePassword'),
  /** More > Change password, with the login token. */
  updatePassword: apiAction<ChangePasswordBody, PasswordChanged>('auth/updatePassword'),
  /** 2. Profile screen refresh. */
  fetchMe: apiAction<void, MeResponse>('auth/fetchMe'),
  /** Splash: load the saved token and, if there is one, check it with /mobile/me. */
  restoreSession: apiAction<void, MeResponse | null>('auth/restoreSession'),
  /** The notification token changed (call it from the messaging library's token listener). */
  registerPushToken: apiAction<string, { updated: boolean }>('auth/registerPushToken'),
  /** More > Logout. */
  logout: apiAction<void, unknown>('auth/logout'),
  /** 79 / 84. Register this phone, or a forgotten password (`forgot`). */
  registerStart: apiAction<RegisterStartPayload, RegisterStart>('auth/registerStart'),
  /** 80 / 85. */
  registerOtp: apiAction<RegisterOtpPayload, RegisterOtpSent>('auth/registerOtp'),
  /** 81 / 86. */
  registerFinish: apiAction<RegisterFinishPayload, RegisterFinish>('auth/registerFinish'),
  /** 82. The waiting screen, by staff ID. */
  registerStatus: apiAction<string, RegisterStatus>('auth/registerStatus'),
  /** 83. With the changeToken of a DEVICE_OTHER login. */
  deviceChange: apiAction<string, { registerAgain: boolean }>('auth/deviceChange'),
};

export type AuthApiKey = keyof typeof authRequests;

/** Clears every module's state (logout, expired session). Handled by the root reducer. */
export const sessionCleared = createAction<string | undefined>('auth/sessionCleared');
/**
 * 401 on a logged-in call: the saga clears the session and opens Login. The payload is the server's sentence when the branch or
 * another phone ended it (DEVICE_CHANGED, PHONE_REMOVED, AGENT_BLOCKED): Login shows it until the agent logs in.
 */
export const sessionExpired = createAction<string | undefined>('auth/sessionExpired');

export interface AuthState {
  user: AgentUser | null;
  isLoggedIn: boolean;
  /** Set when the first login asks for a new password. */
  changeToken: string | null;
  /** Why the password must change: first_login or expired (90 days). */
  changeReason: 'first_login' | 'expired' | null;
  /** Splash finished checking the saved token. */
  sessionChecked: boolean;
  /** Why the last session was ended from outside; shown on Login until the next login. */
  logoutReason: string | null;
  status: StatusMap<AuthApiKey>;
}

const initialState: AuthState = { user: null, isLoggedIn: false, changeToken: null, changeReason: null, sessionChecked: false, logoutReason: null, status: {} };

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    ...statusReducers<AuthApiKey>(),
    loggedIn(state, { payload }: PayloadAction<AgentUser>) {
      state.user = payload;
      state.isLoggedIn = true;
      state.changeToken = null;
      state.logoutReason = null;
    },
    passwordChangeRequired(state, { payload }: PayloadAction<{ token: string; reason?: 'first_login' | 'expired' }>) {
      state.changeToken = payload.token;
      state.changeReason = payload.reason ?? 'first_login';
    },
    userLoaded(state, { payload }: PayloadAction<AgentUser>) {
      state.user = payload;
    },
    sessionChecked(state) {
      state.sessionChecked = true;
    },
  },
  extraReducers: builder => {
    // Keep sessionChecked so Splash does not wait again after a logout.
    builder.addCase(sessionCleared, (_, { payload }) => ({ ...initialState, sessionChecked: true, logoutReason: payload ?? null }));
  },
});

export const authActions = authSlice.actions;
export default authSlice.reducer;
