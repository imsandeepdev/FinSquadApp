import { eventChannel, EventChannel } from 'redux-saga';
import { call, put, select, takeEvery, takeLatest, takeLeading } from 'redux-saga/effects';
import { navigationRef } from '../../../appNavigator/navigationService';
import { NAVIGATE_NAME } from '../../../common/utils/const';
import { clearOpenedFiles } from '../../../common/utils/openFile';
import { askToNotify, getPushToken, onPushToken } from '../../../common/utils/pushToken';
import { getAuthToken, loadAuthToken, saveAuthToken } from '../../Config';
import { getDeviceFields, isLoginSuccess } from '../../Helper/auth/authHelper';
import { authApi } from '../../Request/auth/authApi';
import { authActions, authRequests, sessionCleared, sessionExpired } from '../../Slice/auth/authSlice';
import { masterRequests } from '../../Slice/master/masterSlice';
import type { RootState } from '../../Store';
import { ApiRequestAction } from '../../TypeRequest/common/apiTypes';
import {
  AgentUser,
  ChangePasswordBody,
  DeviceFields,
  LoginCredentials,
  LoginResponse,
  MeResponse,
  PasswordChanged,
  RegisterFinish,
  RegisterFinishPayload,
  RegisterOtpPayload,
  RegisterOtpSent,
  RegisterStart,
  RegisterStartPayload,
  RegisterStatus,
} from '../../TypeRequest/auth/authTypes';
import { clientError, runApi } from '../common/apiSaga';

const resetToLogin = () => {
  if (navigationRef.isReady()) navigationRef.reset({ index: 0, routes: [{ name: NAVIGATE_NAME.LOGIN }] });
};

function* clearSession(reason?: string) {
  yield call(saveAuthToken, null);
  yield call(clearOpenedFiles);
  yield put(sessionCleared(reason));
}

/** Login and password change answer the same way: a token, or a request to change the password. */
function* handleLoginResponse(res: LoginResponse) {
  if (isLoginSuccess(res)) {
    yield call(saveAuthToken, res.token);
    yield put(authActions.loggedIn(res.user));
  } else {
    yield put(authActions.passwordChangeRequired({ token: res.changeToken, reason: res.reason }));
  }
}

function* login(action: ApiRequestAction<LoginCredentials, LoginResponse>) {
  yield* runApi(authActions, 'login', action.meta, function* () {
    const device: DeviceFields = yield call(getDeviceFields);
    const res: LoginResponse = yield call(authApi.login, { ...action.payload, ...device });
    yield* handleLoginResponse(res);
    return res;
  });
}

function* changePassword(action: ApiRequestAction<ChangePasswordBody, LoginResponse>) {
  yield* runApi(authActions, 'changePassword', action.meta, function* () {
    const changeToken: string | null = yield select((s: RootState) => s.auth.changeToken);
    if (!changeToken) throw clientError('NO_CHANGE_TOKEN', 'Please log in again to set your password.');
    const res: LoginResponse = yield call(authApi.changePassword, action.payload, changeToken);
    yield* handleLoginResponse(res);
    return res;
  });
}

function* updatePassword(action: ApiRequestAction<ChangePasswordBody, PasswordChanged>) {
  yield* runApi(authActions, 'updatePassword', action.meta, function* () {
    const res: PasswordChanged = yield call(authApi.changePassword, action.payload);
    return res;
  });
}

function* fetchMe(action: ApiRequestAction<void, MeResponse>) {
  yield* runApi(authActions, 'fetchMe', action.meta, function* () {
    const res: MeResponse = yield call(authApi.me);
    yield put(authActions.userLoaded(res.user));
    return res;
  });
}

function* restoreSession(action: ApiRequestAction<void, MeResponse | null>) {
  yield* runApi(authActions, 'restoreSession', action.meta, function* () {
    try {
      const token: string | null = yield call(loadAuthToken);
      if (!token) return null;
      const res: MeResponse = yield call(authApi.me);
      yield put(authActions.loggedIn(res.user));
      return res;
    } finally {
      yield put(authActions.sessionChecked());
    }
  });
}

function* registerPushToken(action: ApiRequestAction<string, { updated: boolean }>) {
  yield* runApi(authActions, 'registerPushToken', action.meta, function* () {
    const res: { updated: boolean } = yield call(authApi.pushToken, { pushToken: action.payload });
    return res;
  });
}

/** A token belongs to the login that is open now: none while logged out. A failed call is sent again at the next app start. */
function* sendPushToken(token: string) {
  const user: AgentUser | null = yield select((s: RootState) => s.auth.user);
  if (user) yield put(authRequests.registerPushToken(token));
}

/** After every login and every app start with a saved login: this session gets the phone's token. */
function* startPush() {
  if (!getAuthToken()) return;
  const token: string | null = yield call(getPushToken);
  if (token) yield* sendPushToken(token);
  yield call(askToNotify);
}

const newPushTokens = () => eventChannel<string>(emit => onPushToken(emit));

function* logout(action: ApiRequestAction<void, unknown>) {
  yield* runApi(authActions, 'logout', action.meta, function* () {
    try {
      yield call(authApi.logout);
    } catch {
      // Offline or token already gone: still log out on this phone.
    }
    yield* clearSession();
    return null;
  });
}

// 79 to 86 run before a login: `false` keeps their 401 (the 15-minute registerToken ran out) from ending a session.

function* registerStart(action: ApiRequestAction<RegisterStartPayload, RegisterStart>) {
  yield* runApi(authActions, 'registerStart', action.meta, function* () {
    const { staffId, branchId = '', forgot } = action.payload;
    const device: DeviceFields = yield call(getDeviceFields);
    const res: RegisterStart = forgot
      ? yield call(authApi.forgotStart, { staffId, deviceId: device.deviceId })
      : yield call(authApi.registerStart, { staffId, branchId, ...device });
    return res;
  }, false);
}

function* registerOtp(action: ApiRequestAction<RegisterOtpPayload, RegisterOtpSent>) {
  yield* runApi(authActions, 'registerOtp', action.meta, function* () {
    const { password, registerToken, forgot } = action.payload;
    const res: RegisterOtpSent = yield call(authApi.registerOtp, password, registerToken, forgot);
    return res;
  }, false);
}

function* registerFinish(action: ApiRequestAction<RegisterFinishPayload, RegisterFinish>) {
  yield* runApi(authActions, 'registerFinish', action.meta, function* () {
    const { otp, password, registerToken, forgot } = action.payload;
    if (forgot) {
      const changed: RegisterFinish = yield call(authApi.forgotPassword, { otp, password }, registerToken);
      return changed;
    }
    const { deviceName, platform, appVersion }: DeviceFields = yield call(getDeviceFields);
    const res: RegisterFinish = yield call(authApi.register, { otp, password, deviceName, platform, appVersion }, registerToken);
    return res;
  }, false);
}

function* registerStatus(action: ApiRequestAction<string, RegisterStatus>) {
  yield* runApi(authActions, 'registerStatus', action.meta, function* () {
    const device: DeviceFields = yield call(getDeviceFields);
    const res: RegisterStatus = yield call(authApi.registerStatus, { staffId: action.payload, deviceId: device.deviceId });
    return res;
  }, false);
}

function* deviceChange(action: ApiRequestAction<string, { registerAgain: boolean }>) {
  yield* runApi(authActions, 'deviceChange', action.meta, function* () {
    const res: { registerAgain: boolean } = yield call(authApi.deviceChange, action.payload);
    return res;
  }, false);
}

/** The doc: dropdown lookups (3) load once after login, for every form. */
// Without a token no call goes out: a 401 would end the session.
function* loadLookups() {
  if (!getAuthToken()) return;
  yield put(masterRequests.fetchLookups());
}

function* onSessionExpired(action: ReturnType<typeof sessionExpired>) {
  yield* clearSession(action.payload);
  yield call(resetToLogin);
}

export default function* authSaga() {
  yield takeLeading(authRequests.login.type, login);
  yield takeLeading(authRequests.changePassword.type, changePassword);
  yield takeLeading(authRequests.updatePassword.type, updatePassword);
  yield takeLatest(authRequests.fetchMe.type, fetchMe);
  yield takeLeading(authRequests.restoreSession.type, restoreSession);
  yield takeLatest(authRequests.registerPushToken.type, registerPushToken);
  yield takeLeading(authRequests.logout.type, logout);
  yield takeLeading(authRequests.registerStart.type, registerStart);
  yield takeLeading(authRequests.registerOtp.type, registerOtp);
  yield takeLeading(authRequests.registerFinish.type, registerFinish);
  yield takeLeading(authRequests.registerStatus.type, registerStatus);
  yield takeLeading(authRequests.deviceChange.type, deviceChange);
  yield takeLeading(sessionExpired.type, onSessionExpired);
  yield takeLatest(authActions.loggedIn.type, loadLookups);
  yield takeLatest(authActions.loggedIn.type, startPush);
  const tokens: EventChannel<string> = yield call(newPushTokens);
  yield takeEvery(tokens, sendPushToken);
}
