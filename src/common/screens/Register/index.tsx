import React, { useCallback, useEffect, useState } from 'react';
import { Keyboard, Pressable, View } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import {
  ActionBar, ActionBarAction, AppButton, AppIcon, AppText, AppTextInput, Avatar, Callout, Card, InfoNote, ListRow, OtpInput, ScreenLayout, StatusChip,
} from '../../components';
import { BrandTile, Wordmark } from '../../components/BrandMark';
import { useTheme } from '../../utils/provider/themeProvider';
import { NAVIGATE_NAME } from '../../utils/const';
import { useToast } from '../../utils/provider/toastProvider';
import { keepPending } from '../../../reduxSaga/Config';
import { fieldError } from '../../../reduxSaga/Helper/common/apiHelper';
import {
  MIN_PASSWORD, REGISTER_WAITING, markPhoneKnown, cleanStaffId, isLoginSuccess, isOtpError, rememberLogin, managerLine, passwordProblem, refusalOf, waitingFrom, dayAndTimeText,
} from '../../../reduxSaga/Helper/auth/authHelper';
import { callState } from '../../../reduxSaga/Slice/common/apiStatus';
import { authRequests } from '../../../reduxSaga/Slice/auth/authSlice';
import { branchRequests } from '../../../reduxSaga/Slice/branch/branchSlice';
import { Menu } from '../../../reduxSaga/TypeRequest/branch';
import { STAFF_APP } from '../../../staff/nav';
import { useAppDispatch, useAppSelector } from '../../../reduxSaga/Store';
import { ApiError } from '../../../reduxSaga/TypeRequest/common/apiTypes';
import { RegisterStatus, RegisterWaiting, RegisteredStaff } from '../../../reduxSaga/TypeRequest/auth/authTypes';
import CallButton from '../../../agent/screens/CallButton';
import { useCountdown } from '../../../agent/screens/Onboarding/useCountdown';
import PhoneFoot from '../Login/PhoneFoot';
import { getStyles as getHeroStyles } from '../Login/styles';
import { HEAD, POLL_MS, RegisterParams, STEPS, STEP_NAMES, STEP_TITLE, Step } from './const';
import { getStyles } from './styles';

/**
 * Register this phone (79 to 82): Staff ID + Branch ID, a password, the OTP on the mobile HR has, then the Branch Manager approves.
 * `mode: 'forgot'` is the forgotten password (84 to 86): the same steps on the approved phone, without the branch ID and the waiting.
 */
const Register = () => {
  const navigation = useNavigation<any>();
  const params = (useRoute().params ?? {}) as RegisterParams;
  const forgot = params.mode === 'forgot';
  const toast = useToast();
  const { theme: { themeColor: c } } = useTheme();
  const hero = getHeroStyles(c);
  const styles = getStyles(c);
  const dispatch = useAppDispatch();
  const status = useAppSelector(s => s.auth.status);
  const busy = (['registerStart', 'registerOtp', 'registerFinish'] as const).some(k => callState(status, k).loading);
  const checking = callState(status, 'registerStatus').loading;

  const [waiting, setWaiting] = useState<RegisterWaiting | null>(params.waiting ?? null);
  const [step, setStep] = useState<Step>(params.waiting ? 'waiting' : 'ids');
  const [staffId, setStaffId] = useState(params.staffId ?? '');
  const [branchId, setBranchId] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [otp, setOtp] = useState('');
  const [sentTo, setSentTo] = useState('');
  const [registerToken, setRegisterToken] = useState('');
  const [staff, setStaff] = useState<RegisteredStaff | null>(null);
  // The Branch Manager's own phone is approved at once: the button says so.
  const [needsApproval, setNeedsApproval] = useState(true);
  const [error, setError] = useState<ApiError | null>(null);
  /** Why the agent is back at the first step: the request was rejected, or the 15 minutes ran out. */
  const [notice, setNotice] = useState(params.notice ?? '');
  const resend = useCountdown(0);

  // Opened on the waiting screen by a DEVICE_PENDING login: kept, so the app opens here again after a restart.
  useEffect(() => {
    if (params.waiting) keepPending(REGISTER_WAITING, params.waiting).catch(() => {});
  }, [params.waiting]);

  // `stay`: Login does not send the agent back to the waiting screen.
  const toLogin = useCallback(() => {
    // "Already registered", approved, or a new password: next time the app opens on Login.
    markPhoneKnown();
    navigation.replace(NAVIGATE_NAME.LOGIN, { stay: true });
  }, [navigation]);

  const startWaiting = (w: RegisterWaiting) => {
    // Kept on the phone: only the staff ID, the time and the manager; never the password or the OTP.
    keepPending(REGISTER_WAITING, w).catch(() => {});
    markPhoneKnown();
    setWaiting(w);
    setStep('waiting');
  };
  const restart = useCallback((why: string) => {
    keepPending(REGISTER_WAITING, null).catch(() => {});
    setWaiting(null);
    setPassword('');
    setOtp('');
    setError(null);
    setNotice(why);
    setStep('ids');
  }, []);

  const onError = (e: ApiError) => {
    // 80, 81: the registerToken lives 15 minutes.
    if (e.code === 'TOKEN_INVALID') return restart('That took more than 15 minutes. Please start again.');
    if (e.code === 'DEVICE_PENDING') return startWaiting(waitingFrom(staffId, refusalOf(e)));
    if (isOtpError(e)) setOtp('');
    setError(e);
  };

  // 1, then 94: the session opens on this phone and the menu says which Home it is. Anything else: the Login screen.
  const logInNow = () =>
    dispatch(authRequests.login({ staffId, password }, {
      onSuccess: res => {
        if (!isLoginSuccess(res)) return toLogin();
        markPhoneKnown();
        rememberLogin(staffId, res.user);
        const open = (menu?: Menu) => navigation.reset({ index: 0, routes: [{ name: menu?.home === 'BRANCH' ? STAFF_APP : 'MainApp' }] });
        dispatch(branchRequests.fetchMenu(undefined, { onSuccess: open, onError: () => open() }));
      },
      onError: () => {
        toast.show('This phone is approved. Log in now.');
        toLogin();
      },
    }));
  const sendOtp = () =>
    dispatch(authRequests.registerOtp({ password, registerToken, forgot }, {
      onSuccess: res => {
        setSentTo(res.sentTo);
        resend.restart(res.resendAfterSec);
        setOtp('');
        setError(null);
        setStep('otp');
      },
      onError,
    }));

  const next = () => {
    Keyboard.dismiss();
    setError(null);
    if (step === 'ids') {
      dispatch(authRequests.registerStart({ staffId, branchId, forgot }, {
        onSuccess: res => {
          setRegisterToken(res.registerToken);
          setStaff(res.staff);
          setNeedsApproval(res.needsApproval !== false);
          setNotice('');
          setStep('password');
        },
        onError,
      }));
    } else if (step === 'password') {
      sendOtp();
    } else {
      dispatch(authRequests.registerFinish({ otp, password, registerToken, forgot }, {
        onSuccess: res => {
          if (forgot) {
            toast.show('Password changed. Log in with the new password.');
            toLogin();
          } else if (res.status === 'APPROVED') {
            // The Branch Manager's own phone: nobody has to approve it, so the login follows at once.
            logInNow();
          } else {
            startWaiting(waitingFrom(staffId, res));
          }
        },
        onError,
      }));
    }
  };

  // 82: has the Branch Manager decided?
  const waitingFor = waiting?.staffId;
  const check = useCallback((byHand = false) => {
    if (!waitingFor) return;
    dispatch(authRequests.registerStatus(waitingFor, {
      onSuccess: (res: RegisterStatus) => {
        if (res.status === 'APPROVED') {
          keepPending(REGISTER_WAITING, null).catch(() => {});
          toast.show('This phone is approved. Log in now.');
          toLogin();
        } else if (res.status === 'REJECTED') {
          restart(`Your Branch Manager did not approve this phone.${res.rejectReason ? ` Reason: ${res.rejectReason}` : ''}`);
        } else if (res.status === 'NONE') {
          restart('No request is waiting for this phone. Please register again.');
        } else if (byHand) {
          toast.show('Not approved yet', { tone: 'info' });
        }
      },
      onError: e => byHand && toast.show(e.message, { tone: e.status === 0 ? 'warning' : 'danger' }),
    }));
  }, [dispatch, waitingFor, toast, toLogin, restart]);

  useEffect(() => {
    if (step !== 'waiting') return;
    check();
    const id = setInterval(check, POLL_MS);
    return () => clearInterval(id);
  }, [step, check]);

  const problem = passwordProblem(password, '');
  const passwordError = fieldError(error, 'password') || '';
  const staffError = fieldError(error, 'staffId') || '';
  const branchError = fieldError(error, 'branchId') || '';
  const otpWrong = !!error && isOtpError(error);
  const showCallout = !!error && !passwordError && !staffError && !branchError && !otpWrong;

  const canNext =
    step === 'ids' ? staffId.length >= 3 && (forgot || branchId.length >= 2)
    : step === 'password' ? !problem
    : otp.length === 6;

  // The last action is the primary button; the one before it is the small link under it.
  const actions: ActionBarAction[] =
    step === 'waiting'
      ? [
          { label: 'Back to login', onPress: toLogin },
          { label: 'Check now', onPress: () => check(true), loading: checking },
        ]
      : [
          // Small and outlined under the main button, as "Register this phone" is on Login.
          { label: 'Already registered? Log in', icon: 'user', variant: 'secondary', small: true, onPress: toLogin },
          {
            label: step === 'ids' ? 'Continue' : step === 'password' ? 'Send OTP' : forgot ? 'Save password' : needsApproval ? 'Verify & send for approval' : 'Verify & log in',
            icon: step === 'ids' ? 'arrowRight' : undefined,
            onPress: next,
            disabled: !canNext,
            loading: busy,
          },
        ];

  const back = () => {
    if (step === 'password') setStep('ids');
    else if (step === 'otp') setStep('password');
    else toLogin();
    setError(null);
  };

  const now = STEPS.indexOf(step);
  const head = HEAD[step];
  const rules = [
    { text: `At least ${MIN_PASSWORD} characters`, ok: password.length >= MIN_PASSWORD },
    { text: 'A letter and a digit', ok: /[a-z]/i.test(password) && /\d/.test(password) },
  ];

  // Login's graphite block, with a back button and where the agent is in the three steps.
  const header = (
    <View style={hero.hero}>
      <View pointerEvents="none" style={hero.orbBig} />
      <View pointerEvents="none" style={hero.orbSmall} />
      {step === 'waiting' ? (
        <View style={styles.waitRow}>
          <View style={styles.waitIcon}>
            <AppIcon name="clock" size={26} color={c.white} />
          </View>
          <View style={[styles.flex, styles.head]}>
            <AppText variant="h" style={{ color: c.white }}>Waiting for your Branch Manager</AppText>
            <AppText variant="sm" style={{ color: c.inkMuted }} numberOfLines={1}>
              {[waiting?.staffId, waiting?.requestedAt ? `sent ${dayAndTimeText(waiting.requestedAt)}` : null].filter(Boolean).join(' · ')}
            </AppText>
          </View>
        </View>
      ) : (
        <>
          <View style={styles.top}>
            <Pressable style={styles.back} onPress={back} accessibilityRole="button" accessibilityLabel="Back">
              <AppIcon name="chevLeft" size={20} color={c.white} />
            </Pressable>
            <View style={styles.brand}>
              <BrandTile size={28} />
              <Wordmark size={13} inverse />
            </View>
          </View>
          <View style={styles.head}>
            <AppText variant="title" style={{ color: c.white }}>{forgot && step === 'ids' ? 'Forgot password' : head.title}</AppText>
            <AppText variant="sm" style={{ color: c.inkMuted }}>
              {step === 'otp' && sentTo ? `Sent to ${sentTo}.` : forgot && step === 'ids' ? 'Works only on your approved phone.' : head.sub}
            </AppText>
          </View>
          <View style={styles.steps} accessibilityLabel={STEP_TITLE[step]}>
            {STEP_NAMES.map((name, i) => (
              <React.Fragment key={name}>
                {i > 0 ? <View style={styles.bar} /> : null}
                <View style={styles.step}>
                  <View style={[styles.dot, i === now && styles.dotNow, i < now && styles.dotDone]}>
                    {i < now ? <AppIcon name="check" size={14} color={c.white} strokeWidth={3} /> : <AppText variant="caption" bold style={{ color: c.white }}>{i + 1}</AppText>}
                  </View>
                  <AppText variant="xs" bold={i === now} style={{ color: i <= now ? c.white : c.inkMuted }}>{name}</AppText>
                </View>
              </React.Fragment>
            ))}
          </View>
        </>
      )}
    </View>
  );

  return (
    <ScreenLayout
      header={header}
      inkStatusBar
      contentStyle={styles.body}
      footer={<ActionBar actions={actions} hint={step === 'password' && staff ? `The OTP goes to ${staff.mobile}, the mobile HR has.` : undefined} below={step === 'waiting' ? undefined : <PhoneFoot />} />}>
      {notice && step === 'ids' ? <Callout tone="warning" icon="alert" title="Please start again" description={notice} onClose={() => setNotice('')} /> : null}

      {step === 'ids' ? (
        <>
          <Card padded={12} style={styles.card}>
            <AppTextInput
              title="Staff ID"
              required
              placeholder="For example EMP0019"
              value={staffId}
              onChangeText={v => { setStaffId(cleanStaffId(v)); setError(null); }}
              leftIcon="person-outline"
              autoCapitalize="characters"
              isError={!!staffError}
              errorMessage={staffError}
              restInputTextProps={{ autoCorrect: false }}
            />
            {forgot ? null : (
              <AppTextInput
                title="Branch ID"
                required
                placeholder="For example LKO01"
                value={branchId}
                onChangeText={v => { setBranchId(cleanStaffId(v)); setError(null); }}
                leftIcon="business-outline"
                autoCapitalize="characters"
                returnKeyType="go"
                onSubmitEditing={() => canNext && next()}
                isError={!!branchError}
                errorMessage={branchError}
                helperText="Both IDs must belong together."
                restInputTextProps={{ autoCorrect: false }}
              />
            )}
          </Card>
          <InfoNote icon="lock">
            {forgot
              ? 'The OTP goes to the mobile number HR has. On another phone, ask HR to reset your password.'
              : 'This phone is tied to you. Your Branch Manager approves it once, then you log in here.'}
          </InfoNote>
        </>
      ) : null}

      {staff && (step === 'password' || step === 'otp') ? (
        <Card padded={12}>
          <View style={styles.staff}>
            <Avatar name={staff.name} />
            <View style={styles.flex}>
              <AppText variant="body" bold numberOfLines={1}>{staff.name}</AppText>
              <AppText variant="xs" tone="muted" numberOfLines={1}>{[staff.staffId, staff.branch, staff.mobile].filter(Boolean).join(' · ')}</AppText>
            </View>
            <StatusChip label="Found" tone="success" icon="check" size="sm" keepCase />
          </View>
        </Card>
      ) : null}

      {step === 'password' ? (
        <Card padded={12} style={styles.card}>
          <AppTextInput
            title={forgot ? 'New password' : 'Choose a password'}
            required
            placeholder={`At least ${MIN_PASSWORD} characters, letters and digits`}
            value={password}
            onChangeText={v => { setPassword(v); setError(null); }}
            secureTextEntry={!showPassword}
            leftIcon="lock-closed-outline"
            rightIcon={showPassword ? 'eye-off-outline' : 'eye-outline'}
            rightOnPress={() => setShowPassword(s => !s)}
            autoCapitalize="none"
            returnKeyType="go"
            onSubmitEditing={() => canNext && next()}
            isError={!!passwordError}
            errorMessage={passwordError}
            restInputTextProps={{ autoCorrect: false, autoComplete: 'password-new', textContentType: 'newPassword' }}
          />
          <View style={styles.rules}>
            {rules.map(r => (
              <View key={r.text} style={styles.rule}>
                <View style={[styles.ruleDot, r.ok && styles.ruleDotOk]}>
                  <AppIcon name="check" size={10} color={c.white} strokeWidth={3.5} />
                </View>
                <AppText variant="xs" tone={r.ok ? 'success' : 'muted'}>{r.text}</AppText>
              </View>
            ))}
            <AppText variant="xs" tone="subtle">Do not use your name, mobile number or staff ID.</AppText>
          </View>
        </Card>
      ) : null}

      {step === 'otp' ? (
        <>
          <Card padded={12} style={styles.otp}>
            <AppText variant="sm" bold>6-digit OTP</AppText>
            <OtpInput value={otp} onChange={v => { setOtp(v); setError(null); }} state={otpWrong ? 'error' : 'default'} autoFocus />
            {otpWrong ? (
              <AppText variant="xs" tone="danger">
                {`${error!.message}${error!.triesLeft !== undefined ? ` · ${error!.triesLeft} tries left` : ''}`}
              </AppText>
            ) : null}
            <View style={styles.resend}>
              <AppText variant="xs" tone="muted">Did not get it?</AppText>
              <AppButton
                variant="ghost"
                size="sm"
                title={resend.left > 0 ? `Send again in ${resend.label}` : 'Send OTP again'}
                disabled={resend.left > 0 || busy}
                onPress={sendOtp}
              />
            </View>
          </Card>
          {forgot ? null : <InfoNote icon="lock">After this your Branch Manager approves the phone from the web panel. You cannot log in before that.</InfoNote>}
        </>
      ) : null}

      {step === 'waiting' && waiting ? (
        <>
          <Card padded={false}>
            <ListRow icon="checkCircle" tone="success" title="Request sent" subtitle="IDs, password and OTP are done." />
            <ListRow divider icon="clock" tone="warning" title="Branch Manager approves" subtitle="From the web panel. This screen checks every 20 seconds." />
            <ListRow divider icon="lock" tone="neutral" title="Log in on this phone" subtitle="With your Staff ID and password." />
          </Card>
          <Card padded={false}>
            <ListRow
              icon="user"
              title={waiting.branchManager?.name ?? 'Ask at your branch'}
              subtitle={waiting.branchManager ? managerLine({ name: 'Your Branch Manager', mobile: waiting.branchManager.mobile }) : 'No Branch Manager is set for your branch yet.'}
              right={waiting.branchManager?.mobile ? <CallButton phone={waiting.branchManager.mobile} /> : undefined}
            />
          </Card>
        </>
      ) : null}

      {showCallout ? (
        <Callout
          tone={error!.status === 0 ? 'warning' : 'danger'}
          icon={error!.status === 0 ? 'wifiOff' : 'xCircle'}
          title={error!.status === 0 ? 'Could not reach LoanSetu' : error!.code === 'ALREADY_REGISTERED' ? 'Already registered' : 'Not done'}
          description={error!.code === 'NOT_THIS_PHONE' ? `${error!.message} Ask HR to reset your password.` : error!.message}
          action={error!.code === 'ALREADY_REGISTERED' ? { label: 'Log in', onPress: toLogin } : undefined}
        />
      ) : null}
    </ScreenLayout>
  );
};

export default Register;
