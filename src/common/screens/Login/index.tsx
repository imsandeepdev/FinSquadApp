import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Keyboard, TextInput, View } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import {
  ActionBar, AppButton, AppIcon, AppText, AppTextInput, Callout, Card, Reveal, ScreenLayout,
} from '../../components';
import { BrandTile, Wordmark } from '../../components/BrandMark';
import { useRole } from '../../utils/provider/roleProvider';
import { useTheme } from '../../utils/provider/themeProvider';
import { responsiveSize as rs } from '../../res';
import { useDevice } from '../../utils/device';
import { useKeyboard } from '../../utils/provider/keyboardProvider';
import { NAVIGATE_NAME } from '../../utils/const';
import { loadPending } from '../../../reduxSaga/Config';
import { fieldError } from '../../../reduxSaga/Helper/common/apiHelper';
import {
  MIN_PASSWORD, REGISTER_WAITING, REMEMBERED_LOGIN, forgetLogin, markPhoneKnown, rememberLogin, cleanStaffId, isLoginSuccess, loginErrorText, passwordProblem, refusalOf, roleFromUser, waitingFrom, dayAndTimeText,
} from '../../../reduxSaga/Helper/auth/authHelper';
import { callState } from '../../../reduxSaga/Slice/common/apiStatus';
import { authRequests } from '../../../reduxSaga/Slice/auth/authSlice';
import { useAppDispatch, useAppSelector } from '../../../reduxSaga/Store';
import { ApiError } from '../../../reduxSaga/TypeRequest/common/apiTypes';
import { LoginResponse, RegisterWaiting, RememberedLogin } from '../../../reduxSaga/TypeRequest/auth/authTypes';
import { motionEnabled } from '../../utils/motion';
import StaffBadge from './StaffBadge';
import { branchRequests } from '../../../reduxSaga/Slice/branch/branchSlice';
import { Menu } from '../../../reduxSaga/TypeRequest/branch';
import { STAFF_APP } from '../../../staff/nav';
import { DEFAULT_ROLE, TRUST_CHIPS, formatClock, roleFits } from './const';
import PhoneFoot from './PhoneFoot';
import RoleSheet, { RolePill } from './RoleSheet';
import { getStyles } from './styles';

/**
 * Login (API 1): Staff ID + password, on a phone the Branch Manager approved. The role comes from the server's user.
 * When the phone remembers who logged in last, it opens as "welcome back": their staff badge, only the password, "Start duty";
 * "Not <name>?" brings this full form back.
 * A phone that is not approved yet goes to Register; a login on another phone can be moved here (83).
 * A new agent's first login asks for a new password (change-password) before going in.
 */
const Login = () => {
  const navigation = useNavigation<any>();
  const stay = !!(useRoute().params as { stay?: boolean } | undefined)?.stay;
  const { theme: { themeColor: c } } = useTheme();
  const styles = getStyles(c);
  const device = useDevice();
  const { visible: keyboardUp } = useKeyboard();
  const { setRole } = useRole();
  const dispatch = useAppDispatch();
  const passwordRef = useRef<TextInput | null>(null);

  const auth = useAppSelector(s => s.auth);
  const loggingIn = callState(auth.status, 'login').loading || callState(auth.status, 'changePassword').loading;
  const moving = callState(auth.status, 'deviceChange').loading;
  const mustChange = !!auth.changeToken;

  const [staffId, setStaffId] = useState('');
  // Chosen on the full form; a remembered person logs in with the role this phone knows.
  const [role, setLoginRole] = useState(DEFAULT_ROLE);
  const [choosingRole, setChoosingRole] = useState(false);
  // The officer this phone remembers; null = the full form.
  const [remembered, setRemembered] = useState<RememberedLogin | null>(null);
  const [onDuty, setOnDuty] = useState(false);
  const [password, setPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<ApiError | null>(null);
  const [lockedUntil, setLockedUntil] = useState<number | null>(null);
  const [secondsLeft, setSecondsLeft] = useState(0);

  // Wall-clock based, so the server's lock countdown stays right after the app was in the background.
  useEffect(() => {
    if (lockedUntil === null) return;
    const tick = () => {
      const left = Math.ceil((lockedUntil - Date.now()) / 1000);
      if (left > 0) {
        setSecondsLeft(left);
      } else {
        setLockedUntil(null);
        setError(null);
      }
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [lockedUntil]);

  const register = useCallback(
    (params: object = {}) => navigation.navigate(NAVIGATE_NAME.REGISTER, { staffId, ...params }),
    [navigation, staffId],
  );

  // A request of this phone is with the Branch Manager: the waiting screen opens again after a restart. Only when Login first
  // opens, and not when the agent came back from that screen (`stay`): another officer of this phone must be able to log in.
  useEffect(() => {
    if (stay) return;
    let here = true;
    loadPending<RegisterWaiting>(REGISTER_WAITING)
      .then(waiting => here && waiting && navigation.navigate(NAVIGATE_NAME.REGISTER, { waiting }))
      .catch(() => {});
    return () => {
      here = false;
    };
  }, [navigation, stay]);

  useEffect(() => {
    let here = true;
    loadPending<RememberedLogin>(REMEMBERED_LOGIN)
      .then(who => {
        if (!here || !who?.staffId || !who.name) return;
        setRemembered(who);
        setStaffId(who.staffId);
      })
      .catch(() => {});
    return () => {
      here = false;
    };
  }, []);
  const welcomeBack = !!remembered && !mustChange;
  const notMe = () => {
    forgetLogin();
    setRemembered(null);
    setLoginRole(DEFAULT_ROLE);
    setStaffId('');
    setPassword('');
    setError(null);
  };

  const locked = lockedUntil !== null;
  const newPasswordProblem = passwordProblem(newPassword, password);
  const canSubmit = mustChange
    ? !newPasswordProblem && !loggingIn
    : staffId.length >= 3 && !!password && !loggingIn && !locked;

  const onStaffId = (v: string) => {
    setStaffId(cleanStaffId(v));
    setError(null);
  };
  const onPassword = (v: string) => {
    setPassword(v);
    setError(null);
  };

  const onLoggedIn = (res: LoginResponse) => {
    if (!isLoginSuccess(res)) {
      // First login: the server wants a new password; the form switches to it.
      setNewPassword('');
      return;
    }
    // The role chosen on the form must be the one the server gave: if not, this session ends at once and nobody goes in.
    if (!remembered && !roleFits(role, res.user.role)) {
      const message = `${staffId} is not a ${role}${res.user.role ? `: this staff ID is a ${res.user.role}` : ''}. Choose the right role.`;
      dispatch(authRequests.logout());
      setPassword('');
      setError({ status: 400, code: 'ROLE_MISMATCH', message, fields: { role: message } } as unknown as ApiError);
      return;
    }
    markPhoneKnown();
    rememberLogin(staffId, res.user);
    setRole(roleFromUser(res.user));
    // The menu (94) says which Home this person has: the field agent's, or the branch's. A server without it keeps the agent's.
    const open = (menu?: Menu) => {
      const home = menu?.home === 'BRANCH' ? STAFF_APP : 'MainApp';
      // Welcome back: the "On duty" stamp lands on the badge before Home opens.
      if (remembered && motionEnabled()) {
        setOnDuty(true);
        setTimeout(() => navigation.replace(home), 750);
      } else {
        navigation.replace(home);
      }
    };
    dispatch(branchRequests.fetchMenu(undefined, { onSuccess: open, onError: () => open() }));
  };
  const onFailed = (e: ApiError) => {
    // The password was right and this phone's request is with the Branch Manager.
    if (e.code === 'DEVICE_PENDING') return register({ waiting: waitingFrom(staffId, refusalOf(e)) });
    setError(e);
    if (e.code === 'INVALID_CREDENTIALS') {
      setPassword('');
      passwordRef.current?.focus();
    }
    if (e.code === 'RATE_LIMITED' && e.retryAfterSec) {
      setSecondsLeft(e.retryAfterSec);
      setLockedUntil(Date.now() + e.retryAfterSec * 1000);
    }
  };

  const submit = () => {
    if (!canSubmit) return;
    Keyboard.dismiss();
    setError(null);
    if (mustChange) {
      dispatch(authRequests.changePassword({ oldPassword: password, newPassword }, { onSuccess: onLoggedIn, onError: onFailed }));
      return;
    }
    dispatch(authRequests.login({ staffId, password }, { onSuccess: onLoggedIn, onError: onFailed }));
  };

  // 83: the other phone is logged out at once, then this phone registers (79).
  const moveHere = () => {
    const changeToken = error ? refusalOf(error).changeToken : undefined;
    if (!changeToken) return;
    dispatch(authRequests.deviceChange(changeToken, {
      onSuccess: () => {
        setError(null);
        register();
      },
      onError: setError,
    }));
  };

  const header = welcomeBack ? (
    <StaffBadge who={remembered!} onDuty={onDuty} slim={keyboardUp} />
  ) : (
    <View style={[styles.hero, keyboardUp && styles.heroSlim]}>
      <View pointerEvents="none" style={styles.orbBig} />
      <View pointerEvents="none" style={styles.orbSmall} />
      <Reveal>
        <View style={styles.brand}>
          <BrandTile size={40} />
          <View style={styles.brandText}>
            <Wordmark size={19} inverse />
            <View style={styles.agentRow}>
              <View style={styles.dash} />
              <AppText variant="caps" style={{ color: c.inkMuted }}>Branch app</AppText>
            </View>
          </View>
        </View>
      </Reveal>
      {keyboardUp ? null : (
        <>
          <Reveal index={1}>
            <View style={styles.welcome}>
              <AppText variant="title" style={{ color: c.white }}>{mustChange ? 'Set a new password' : 'Welcome back'}</AppText>
              <AppText variant="sm" style={{ color: c.inkMuted }}>
                {mustChange
                  ? auth.changeReason === 'expired' ? 'Your password is 90 days old: choose a new one.' : 'First login on LoanSetu: choose your own password.'
                  : 'Sign in to your LoanSetu account.'}
              </AppText>
            </View>
          </Reveal>
          <Reveal index={2}>
            <View style={styles.chips}>
              {TRUST_CHIPS.map(t => (
                <View key={t.label} style={styles.chip}>
                  <AppIcon name={t.icon} size={12} color={c.inkMuted} />
                  <AppText variant="caption" bold style={{ color: c.white, fontSize: rs(11), lineHeight: rs(14) }}>{t.label}</AppText>
                </View>
              ))}
            </View>
          </Reveal>
        </>
      )}
    </View>
  );

  // Errors the server tied to a field go under it; the rest go in the callout.
  const version = `v${device.appVersion} (${device.build}) · LoanSetu Finance Ltd · RBI-registered NBFC`;
  const staffFieldError = fieldError(error, 'staffId') || '';
  const passwordFieldError = fieldError(error, mustChange ? 'newPassword' : 'password') || '';
  const showCallout = !!error && !locked && !staffFieldError && !passwordFieldError;
  const otherPhone = error?.code === 'DEVICE_OTHER' ? refusalOf(error).device : undefined;
  const canRegister = error?.code === 'NOT_REGISTERED' || error?.code === 'DEVICE_REJECTED';

  return (
    <ScreenLayout
      header={header}
      inkStatusBar
      contentStyle={{ paddingTop: rs(12), gap: rs(10) }}
      footer={
        <ActionBar
          // The role stands small over "Log in"; a tap opens the roles from the bottom. A remembered person has theirs on the badge.
          hint={mustChange || welcomeBack ? version : <RolePill role={role} wrong={error?.code === ('ROLE_MISMATCH' as never)} onPress={() => { Keyboard.dismiss(); setChoosingRole(true); }} />}
          // "Register this phone" stays pinned at the bottom, under Log in (the last action is the primary one).
          actions={[
            ...(mustChange || welcomeBack ? [] : [{ label: 'Register this phone', icon: 'smartphone' as const, variant: 'secondary' as const, small: true, onPress: () => register() }]),
            { label: mustChange ? 'Save password' : welcomeBack ? 'Start duty' : 'Log in', onPress: submit, disabled: (!canSubmit && !loggingIn) || onDuty, loading: loggingIn },
          ]}
          // Under "Register this phone": this phone's session, then the version.
          below={welcomeBack ? undefined : <PhoneFoot version={!mustChange} />}
        />
      }>
      <Card padded={12} style={styles.formCard}>
        {mustChange ? (
          <AppTextInput
            title="New password"
            placeholder={`At least ${MIN_PASSWORD} characters, letters and digits`}
            value={newPassword}
            onChangeText={v => { setNewPassword(v); setError(null); }}
            secureTextEntry={!showPassword}
            leftIcon="lock-closed-outline"
            rightIcon={showPassword ? 'eye-off-outline' : 'eye-outline'}
            rightOnPress={() => setShowPassword(s => !s)}
            autoCapitalize="none"
            returnKeyType="go"
            onSubmitEditing={submit}
            isError={!!passwordFieldError || (newPassword.length >= MIN_PASSWORD && !!newPasswordProblem)}
            errorMessage={passwordFieldError || newPasswordProblem || ''}
            restInputTextProps={{ autoCorrect: false, autoComplete: 'password-new', textContentType: 'newPassword' }}
          />
        ) : (
          <>
            {welcomeBack ? null : (
              <AppTextInput
                title="Staff ID"
                placeholder="Staff ID, for example EMP0019"
                value={staffId}
                onChangeText={onStaffId}
                leftIcon="person-outline"
                autoCapitalize="characters"
                returnKeyType="next"
                onSubmitEditing={() => passwordRef.current?.focus()}
                isError={!!staffFieldError}
                errorMessage={staffFieldError}
                restInputTextProps={{ autoCorrect: false, autoComplete: 'username', textContentType: 'username', submitBehavior: 'submit' }}
              />
            )}
            <AppTextInput
              ref={passwordRef}
              title="Password"
              placeholder="Password"
              value={password}
              onChangeText={onPassword}
              secureTextEntry={!showPassword}
              leftIcon="lock-closed-outline"
              rightIcon={showPassword ? 'eye-off-outline' : 'eye-outline'}
              rightOnPress={() => setShowPassword(s => !s)}
              autoCapitalize="none"
              returnKeyType="go"
              onSubmitEditing={submit}
              isError={!!passwordFieldError}
              errorMessage={passwordFieldError}
              restInputTextProps={{ autoCorrect: false, autoComplete: 'password', textContentType: 'password' }}
            />
            <View style={welcomeBack ? styles.links : styles.forgot}>
              <AppButton variant="ghost" size="sm" title="Forgot password?" onPress={() => register({ mode: 'forgot' })} />
              {welcomeBack ? <AppButton variant="ghost" size="sm" title={`Not ${remembered!.name.split(' ')[0]}?`} onPress={notMe} /> : null}
            </View>
          </>
        )}
      </Card>

      {auth.logoutReason && !error ? (
        <Callout key="ended" tone="warning" icon="alert" title="You were logged out" description={auth.logoutReason} />
      ) : null}

      {locked ? (
        <Callout key="status" tone="warning" icon="hourglass" title="Too many login attempts" description={error?.message ?? 'Try again later.'}>
          <AppText num style={styles.countdown}>{formatClock(secondsLeft)}</AppText>
        </Callout>
      ) : otherPhone ? (
        <Callout
          key="status"
          tone="warning"
          icon="smartphone"
          title="You are logged in on another phone"
          description={`${otherPhone.name}${otherPhone.since ? ` · since ${dayAndTimeText(otherPhone.since)}` : ''}. Continue here and that phone is logged out at once. Work filled there without network and not sent yet stays on that phone. This phone then needs your Branch Manager's approval again.`}>
          <AppButton size="sm" title="Continue on this phone" loading={moving} onPress={moveHere} />
        </Callout>
      ) : showCallout ? (
        <Callout
          key="status"
          tone={error!.status === 0 ? 'warning' : 'danger'}
          icon={error!.status === 0 ? 'wifiOff' : 'xCircle'}
          title={error!.status === 0 ? 'Could not reach LoanSetu' : error!.code === ('ROLE_MISMATCH' as never) ? 'This is not your role' : 'Could not log in'}
          description={loginErrorText(error!)}
          action={canRegister ? { label: 'Register this phone', onPress: () => register() } : undefined}
        />
      ) : null}

      <RoleSheet visible={choosingRole} value={role} onSelect={v => { setLoginRole(v); setError(null); }} onClose={() => setChoosingRole(false)} />
    </ScreenLayout>
  );
};

export default Login;
