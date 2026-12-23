import React, { useEffect, useRef, useState } from 'react';
import { Keyboard, TextInput, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import {
  ActionBar, AppButton, AppIcon, AppText, AppTextInput, Callout, Card, Reveal, ScreenLayout,
} from '../../components';
import { BrandTile, Wordmark } from '../../components/BrandMark';
import { useRole } from '../../utils/provider/roleProvider';
import { useTheme } from '../../utils/provider/themeProvider';
import { responsiveSize as rs } from '../../res';
import { useDevice } from '../../utils/device';
import { useKeyboard } from '../../utils/provider/keyboardProvider';
import { fieldError } from '../../reduxSaga/Helper/common/apiHelper';
import { MIN_PASSWORD, isLoginSuccess, loginErrorText, passwordProblem, roleFromUser } from '../../reduxSaga/Helper/auth/authHelper';
import { callState } from '../../reduxSaga/Slice/common/apiStatus';
import { authRequests } from '../../reduxSaga/Slice/auth/authSlice';
import { useAppDispatch, useAppSelector } from '../../reduxSaga/Store';
import { ApiError } from '../../reduxSaga/TypeRequest/common/apiTypes';
import { LoginResponse } from '../../reduxSaga/TypeRequest/auth/authTypes';
import { MOBILE_RE, TRUST_CHIPS, formatClock } from './const';
import { getStyles } from './styles';

// shortcut: dev-only test login from a git-ignored file (Metro gives an empty module without it); remove before release.
const DEV_LOGIN: { mobile: string; password: string } | null | undefined = __DEV__ ? require('./devLogin.local').DEV_LOGIN : null;

/**
 * Login (API 1): agent mobile + password. The role comes from the server's user.
 * A new agent's first login asks for a new password (change-password) before going in.
 */
const Login = () => {
  const navigation = useNavigation<any>();
  const { theme: { themeColor: c } } = useTheme();
  const styles = getStyles(c);
  const device = useDevice();
  const { visible: keyboardUp } = useKeyboard();
  const { setRole } = useRole();
  const dispatch = useAppDispatch();
  const passwordRef = useRef<TextInput | null>(null);

  const auth = useAppSelector(s => s.auth);
  const loggingIn = callState(auth.status, 'login').loading || callState(auth.status, 'changePassword').loading;
  const mustChange = !!auth.changeToken;

  const [mobile, setMobile] = useState('');
  const [password, setPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [mobileError, setMobileError] = useState('');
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

  const locked = lockedUntil !== null;
  const newPasswordProblem = passwordProblem(newPassword, password);
  const canSubmit = mustChange
    ? !newPasswordProblem && !loggingIn
    : mobile.length === 10 && !!password && !loggingIn && !locked;

  const onMobile = (v: string) => {
    setMobile(v.replace(/\D/g, '').slice(0, 10));
    setMobileError('');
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
    setRole(roleFromUser(res.user));
    navigation.replace('MainApp');
  };
  const onFailed = (e: ApiError) => {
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
    if (!MOBILE_RE.test(mobile)) {
      setMobileError('A mobile number starts with 6, 7, 8 or 9.');
      return;
    }
    dispatch(authRequests.login({ mobile, password }, { onSuccess: onLoggedIn, onError: onFailed }));
  };

  const header = (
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
              <AppText variant="caps" style={{ color: c.inkMuted }}>Agent app</AppText>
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
                  : 'Sign in to your LoanSetu agent account.'}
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
  const mobileFieldError = mobileError || fieldError(error, 'mobile') || '';
  const passwordFieldError = fieldError(error, mustChange ? 'newPassword' : 'password') || '';
  const showCallout = !!error && !locked && !mobileFieldError && !passwordFieldError;

  return (
    <ScreenLayout
      header={header}
      inkStatusBar
      contentStyle={{ paddingTop: rs(12), gap: rs(10) }}
      footer={
        <ActionBar
          hint={`v${device.appVersion} (${device.build}) · LoanSetu Finance Ltd · RBI-registered NBFC`}
          actions={[{ label: mustChange ? 'Save password' : 'Log in', onPress: submit, disabled: !canSubmit && !loggingIn, loading: loggingIn }]}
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
            <AppTextInput
              title="Mobile number"
              placeholder="10-digit mobile"
              value={mobile}
              onChangeText={onMobile}
              leftIcon="call-outline"
              keyboardType="number-pad"
              maxLength={10}
              returnKeyType="next"
              onSubmitEditing={() => passwordRef.current?.focus()}
              isError={!!mobileFieldError}
              errorMessage={mobileFieldError}
              restInputTextProps={{ autoComplete: 'tel', textContentType: 'telephoneNumber', submitBehavior: 'submit' }}
            />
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
          </>
        )}
      </Card>

      {locked ? (
        <Callout key="status" tone="warning" icon="hourglass" title="Too many login attempts" description={error?.message ?? 'Try again later.'}>
          <AppText num style={styles.countdown}>{formatClock(secondsLeft)}</AppText>
        </Callout>
      ) : showCallout ? (
        <Callout
          key="status"
          tone={error!.status === 0 ? 'warning' : 'danger'}
          icon={error!.status === 0 ? 'wifiOff' : 'xCircle'}
          title={error!.status === 0 ? 'Could not reach LoanSetu' : 'Could not log in'}
          description={loginErrorText(error!)}
        />
      ) : null}

      {DEV_LOGIN?.mobile && DEV_LOGIN.password && !mustChange ? (
        <AppButton
          variant="ghost"
          size="sm"
          icon="key"
          title="Fill test login (dev only)"
          onPress={() => {
            onMobile(DEV_LOGIN.mobile);
            onPassword(DEV_LOGIN.password);
          }}
        />
      ) : null}

      <View style={styles.forgot}>
        <AppIcon name="help" size={14} color={c.textSubtle} />
        <AppText variant="caption" tone="subtle" numberOfLines={1} adjustsFontSizeToFit style={styles.flex}>
          Forgot password? Ask your branch manager to reset it.
        </AppText>
      </View>

      <Card padded={10}>
        <View style={styles.session}>
          <View style={styles.sessionTile}>
            <AppIcon name="smartphone" size={18} color={c.primaryLightText} />
          </View>
          <View style={styles.flex}>
            <AppText variant="sm" bold numberOfLines={1}>This phone gets its own session</AppText>
            <AppText variant="caption" tone="muted" numberOfLines={1}>
              {`${device.name} · ${device.os} · App ${device.appVersion} · valid 30 days`}
            </AppText>
          </View>
          <AppIcon name="shieldCheck" size={18} color={c.tone.success.solid} />
        </View>
      </Card>
    </ScreenLayout>
  );
};

export default Login;
