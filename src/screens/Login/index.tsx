import React, { useEffect, useRef, useState } from 'react';
import { Keyboard, TextInput, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import {
  ActionBar, AppIcon, AppText, AppTextInput, Callout, Card, Eyebrow, Reveal, ScreenLayout,
} from '../../components';
import { BrandTile, Wordmark } from '../../components/BrandMark';
import { useRole, UserRole } from '../../utils/provider/roleProvider';
import { useTheme } from '../../utils/provider/themeProvider';
import { responsiveSize as rs } from '../../res';
import { useDevice } from '../../utils/device';
import { useKeyboard } from '../../utils/provider/keyboardProvider';
import {
  EMAIL_LOOKS_VALID, LOCK_SECONDS, LOGIN_DELAY_MS, MAX_ATTEMPTS, MIN_PASSWORD, ROLE_OPTIONS, TRUST_CHIPS, WRONG_PASSWORD, formatClock,
} from './const';
import { getStyles } from './styles';

/**
 * Login, shared by every loan product. Demo rules (no server): an email-looking value and a
 * password of 6+ characters get in; the password "wrong" plays the 401; the 3rd miss locks
 * the button for 15 minutes.
 */
const Login = () => {
  const navigation = useNavigation<any>();
  const { theme: { themeColor: c } } = useTheme();
  const styles = getStyles(c);
  const device = useDevice();
  const { visible: keyboardUp } = useKeyboard();
  const { setRole } = useRole();
  const passwordRef = useRef<TextInput | null>(null);
  const loginTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const [role, setPickedRole] = useState<UserRole>('FIELD_OFFICER');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [emailError, setEmailError] = useState('');
  const [rejected, setRejected] = useState(false);
  const [attempts, setAttempts] = useState(0);
  const [lockedUntil, setLockedUntil] = useState<number | null>(null);
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [loading, setLoading] = useState(false);

  useEffect(
    () => () => {
      if (loginTimer.current) {
        clearTimeout(loginTimer.current);
      }
    },
    [],
  );

  // Wall-clock based, so the countdown stays right after the app was in the background.
  useEffect(() => {
    if (lockedUntil === null) {
      return;
    }
    const tick = () => {
      const left = Math.ceil((lockedUntil - Date.now()) / 1000);
      if (left > 0) {
        setSecondsLeft(left);
      } else {
        setLockedUntil(null);
        setAttempts(0);
        setRejected(false);
      }
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [lockedUntil]);

  const locked = lockedUntil !== null;
  const canSubmit = !!email.trim() && !!password && !loading && !locked;

  const onEmail = (v: string) => {
    setEmail(v);
    setEmailError('');
    setRejected(false);
  };
  const onPassword = (v: string) => {
    setPassword(v);
    setRejected(false);
  };

  const submit = () => {
    if (!canSubmit) {
      return;
    }
    if (!EMAIL_LOOKS_VALID.test(email.trim())) {
      setEmailError('Enter the full email your branch gave you.');
      return;
    }
    Keyboard.dismiss();
    setLoading(true);
    loginTimer.current = setTimeout(() => {
      if (password === WRONG_PASSWORD || password.length < MIN_PASSWORD) {
        const next = attempts + 1;
        setLoading(false);
        setPassword('');
        setRejected(true);
        setAttempts(next);
        if (next >= MAX_ATTEMPTS) {
          setSecondsLeft(LOCK_SECONDS);
          setLockedUntil(Date.now() + LOCK_SECONDS * 1000);
        } else {
          passwordRef.current?.focus();
        }
        return;
      }
      setRole(role);
      navigation.replace('MainApp');
    }, LOGIN_DELAY_MS);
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
              <AppText variant="title" style={{ color: c.white }}>Welcome back</AppText>
              <AppText variant="sm" style={{ color: c.inkMuted }}>Sign in to your LoanSetu agent account.</AppText>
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

  return (
    <ScreenLayout
      header={header}
      inkStatusBar
      contentStyle={{ paddingTop: rs(12), gap: rs(10) }}
      footer={
        <ActionBar
          hint={`v${device.appVersion} (${device.build}) · LoanSetu Finance Ltd · RBI-registered NBFC`}
          actions={[{ label: 'Log in', onPress: submit, disabled: !canSubmit && !loading, loading }]}
        />
      }>
      <Card padded={12} style={styles.formCard}>
        <AppTextInput
          title="Email"
          placeholder="name@loansetu.in"
          value={email}
          onChangeText={onEmail}
          leftIcon="mail-outline"
          keyboardType="email-address"
          autoCapitalize="none"
          returnKeyType="next"
          onSubmitEditing={() => passwordRef.current?.focus()}
          isError={!!emailError}
          errorMessage={emailError}
          restInputTextProps={{ autoCorrect: false, autoComplete: 'email', textContentType: 'username', submitBehavior: 'submit' }}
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
          restInputTextProps={{ autoCorrect: false, autoComplete: 'password', textContentType: 'password' }}
        />
      </Card>

      {locked ? (
        <Callout key="status" tone="warning" icon="hourglass" title="Too many login attempts" description="Try again in 15 minutes.">
          <AppText num style={styles.countdown}>{formatClock(secondsLeft)}</AppText>
        </Callout>
      ) : rejected ? (
        <Callout key="status" tone="danger" icon="xCircle" title="Email or password is incorrect." description="Check them and try again." />
      ) : null}

      <View style={styles.forgot}>
        <AppIcon name="help" size={14} color={c.textSubtle} />
        <AppText variant="caption" tone="subtle" numberOfLines={1} adjustsFontSizeToFit style={styles.flex}>
          Forgot password? Ask your branch manager to reset it.
        </AppText>
      </View>

      <View style={styles.demo}>
        <Eyebrow>Demo · sign in as</Eyebrow>
        <View style={styles.roleRow}>
          {ROLE_OPTIONS.map(o => {
            const on = o.id === role;
            return (
              <View key={o.id} style={styles.roleSlot}>
                <Card variant={on ? 'selected' : 'default'} padded={false} onPress={() => setPickedRole(o.id)} style={styles.roleCard}>
                  <View style={[styles.roleTile, on && styles.roleTileOn]}>
                    <AppIcon name={o.icon} size={16} color={on ? c.white : c.primaryLightText} />
                  </View>
                  <View style={styles.roleLabel}>
                    <AppText variant="caption" bold align="center" numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>{o.label}</AppText>
                  </View>
                  {on ? <View style={styles.roleTick}><AppIcon name="checkCircle" size={14} color={c.primaryText} /></View> : null}
                </Card>
              </View>
            );
          })}
        </View>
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
