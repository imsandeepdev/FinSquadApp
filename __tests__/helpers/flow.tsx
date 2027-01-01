/**
 * Click-through test harness: mounts the REAL navigator (tabs + every microfinance route) with
 * all providers, then lets a test "use" the app: press buttons by their label, type into fields
 * by placeholder, and assert which screen it landed on.
 *
 *   const app = await launch();                 // starts on the Home tab
 *   await app.press('Start');                   // taps the button/row whose text contains "Start"
 *   app.expectRoute(MFI_ROUTES.CENTER_MEETING);
 *   await app.type('Full name', 'Sunita Devi'); // by placeholder (or label text above the input)
 *
 * Matching rules: the smallest pressable whose text contains the label wins; ties go to the
 * most recently opened screen (the top of the stack). Disabled controls throw, like a real tap
 * that does nothing would fail the user's expectation.
 */
import React from 'react';
import ReactTestRenderer, { ReactTestInstance } from 'react-test-renderer';
import { NavigationContainer, createNavigationContainerRef } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';
import { Provider } from 'react-redux';

import { ThemeProvider } from '../../src/common/utils/provider/themeProvider';
import { RoleProvider } from '../../src/common/utils/provider/roleProvider';
import { ToastProvider } from '../../src/common/utils/provider/toastProvider';
import { DialogProvider } from '../../src/common/utils/provider/dialogProvider';
import { KeyboardProvider } from '../../src/common/utils/provider/keyboardProvider';
import { MFI_SCREENS } from '../../src/agent/routes';
import { STAFF_SCREENS } from '../../src/staff/routes';
import StaffTabs from '../../src/staff/StaffTabs';
import { STAFF_APP } from '../../src/staff/nav';
import BottomTabs from '../../src/agent/BottomTabs';
import Splash from '../../src/common/screens/Splash';
import Login from '../../src/common/screens/Login';
import Register from '../../src/common/screens/Register';
import { MFI_ROUTES } from '../../src/common/utils/const';
import { keepPending, saveAuthToken } from '../../src/reduxSaga/Config';
import { PHONE_KNOWN, REMEMBERED_LOGIN } from '../../src/reduxSaga/Helper/auth/authHelper';
import { authActions, sessionCleared } from '../../src/reduxSaga/Slice/auth/authSlice';
import { masterActions } from '../../src/reduxSaga/Slice/master/masterSlice';
import { onboardingActions } from '../../src/reduxSaga/Slice/onboarding/onboardingSlice';
import { store } from '../../src/reduxSaga/Store';
import * as fake from './fakeApi';

export { fake };

/** Where the open customer is when a test starts on that screen (the step before it is done). */
const STAGE_FOR: Record<string, fake.Stage> = {
  [MFI_ROUTES.CONSENT]: 'captured',
  [MFI_ROUTES.AADHAAR_KYC]: 'consented',
  [MFI_ROUTES.FACE_MATCH]: 'aadhaar',
  [MFI_ROUTES.PERSONAL_DETAILS]: 'photo',
  [MFI_ROUTES.ADDRESS]: 'personal',
  [MFI_ROUTES.OTHER_KYC]: 'address',
  [MFI_ROUTES.CREDIT_CHECK]: 'kyc',
  [MFI_ROUTES.APPLICATION_HUB]: 'checked',
  [MFI_ROUTES.INCOME_ASSESSMENT]: 'checked',
  [MFI_ROUTES.LOAN_APPLICATION]: 'income',
  [MFI_ROUTES.KFS]: 'grouped',
};

export interface LaunchOptions {
  /** Logged in with a valid token (default: true except on Splash / Login). */
  session?: boolean;
  /** Who logged in on this phone last: Login opens as "welcome back". */
  remembered?: { staffId: string; name: string; branch?: string | null };
  /** Nobody has registered or logged in on this phone yet: Splash opens Register. */
  firstOpen?: boolean;
  /** Only a valid token saved in the keychain from an earlier login (what Splash restores); the store starts empty. */
  savedToken?: boolean;
  /** Runs on the fresh fake server before the app mounts (e.g. fake.api().failNext.set(...)). */
  setup?: () => void;
  /** Stage of the open demo customer (Sunita Devi); null = no customer open. Default follows the screen. */
  stage?: fake.Stage | null;
  /** Fields of the seeded customer (e.g. a voterId for a credit check scenario). */
  customer?: Parameters<typeof fake.seedCustomer>[1];
}

const Stack = createStackNavigator();

const textOf = (n: ReactTestInstance | string): string =>
  typeof n === 'string' ? n : n.children.map(c => textOf(c as any)).join('');

export interface App {
  tree: ReactTestRenderer.ReactTestRenderer;
  route: () => string;
  /** Concatenated visible text of the whole mounted tree (all open screens). */
  text: () => string;
  press: (label: string, opts?: { exact?: boolean }) => Promise<void>;
  type: (placeholder: string, value: string) => Promise<void>;
  see: (label: string) => boolean;
  expectRoute: (name: string) => void;
  /** Goes back like the header chevron / Android back. */
  back: () => Promise<void>;
  /** Fast-forward timers (OTP resend, toasts...). */
  wait: (ms: number) => Promise<void>;
  unmount: () => Promise<void>;
}

/**
 * Fresh fake server and store for each launch. A session puts a token in place like a restored login
 * (with the lookups and consent texts loaded); a stage seeds Sunita Devi and opens her file.
 */
async function prepare(initial: string, opts: LaunchOptions) {
  fake.reset();
  fake.install();
  store.dispatch(sessionCleared());
  const session = opts.session ?? (!opts.savedToken && !['Splash', 'Login', 'Register'].includes(initial));
  // Most tests are on a phone that was used before; `firstOpen` is the very first opening of the app.
  await keepPending(PHONE_KNOWN, opts.firstOpen ? null : true);
  // The phone remembers nobody unless the test says so: Login is the full form.
  await keepPending(REMEMBERED_LOGIN, opts.remembered ?? null);
  await saveAuthToken(session || opts.savedToken ? fake.issueToken() : null);
  // After the clear and the token: a setup may put its own person or menu in the store.
  opts.setup?.();
  if (!session) return;
  store.dispatch(authActions.loggedIn(fake.USER as any));
  store.dispatch(masterActions.lookupsLoaded(fake.LOOKUPS as any));
  store.dispatch(masterActions.consentTextsLoaded({ items: fake.CONSENT_TEXTS as any, language: 'en' }));
  const stage = opts.stage === undefined ? STAGE_FOR[initial] ?? 'consented' : opts.stage;
  if (stage) store.dispatch(onboardingActions.fileLoaded(fake.fileOf(fake.seedCustomer(stage, opts.customer)) as any));
}

/** Lets pending promise chains (saga -> fetch -> response -> store) finish without moving fake timers. */
export const settle = async () => {
  for (let i = 0; i < 200; i++) await Promise.resolve();
};

export async function launch(initial: string = 'MainApp', params?: object, opts: LaunchOptions = {}): Promise<App> {
  const ref = createNavigationContainerRef<any>();
  let tree!: ReactTestRenderer.ReactTestRenderer;
  // Inside act: apps from earlier launches in the same test may still be mounted and subscribed to the store.
  await ReactTestRenderer.act(async () => prepare(initial, opts));
  await ReactTestRenderer.act(async () => {
    tree = ReactTestRenderer.create(
      <Provider store={store}>
      <ThemeProvider>
        
          <RoleProvider>
            <ToastProvider>
             <DialogProvider>
              <KeyboardProvider>
              <NavigationContainer ref={ref}>
                <Stack.Navigator initialRouteName={initial} screenOptions={{ headerShown: false, animation: 'none' }}>
                  <Stack.Screen name="MainApp" component={BottomTabs} />
                  <Stack.Screen name="Splash" component={Splash} />
                  <Stack.Screen name="Login" component={Login} />
                  <Stack.Screen name="Register" component={Register} initialParams={initial === 'Register' ? params : undefined} />
                  <Stack.Screen name={STAFF_APP} component={StaffTabs} />
                  {[...MFI_SCREENS, ...STAFF_SCREENS].map(s => (
                    <Stack.Screen key={s.name} name={s.name} component={s.component} initialParams={s.name === initial ? params : undefined} />
                  ))}
                </Stack.Navigator>
              </NavigationContainer>
              </KeyboardProvider>
             </DialogProvider>
            </ToastProvider>
          </RoleProvider>
        
      </ThemeProvider>
      </Provider>,
    );
  });

  // The handler's own promise is NOT awaited: a handler that opens a confirm dialog only settles after the
  // user answers, so awaiting it would deadlock the test. act() still flushes the resulting updates,
  // including the fake API's answers (promise chains, no timers) to the requests the tap started.
  const act = (fn: () => unknown) => ReactTestRenderer.act(async () => { fn(); await settle(); });
  await act(() => undefined); // requests the first screen made on mount
  // A tab that is not open shows only its icon: it goes by its accessibility label, as a screen reader says it.
  const nameOf = (n: ReactTestInstance) => textOf(n) || (n.props.accessibilityRole === 'tab' ? String(n.props.accessibilityLabel ?? '') : '');
  const pressables = (label: string, exact?: boolean) =>
    tree.root
      .findAll(n => typeof n.props.onPress === 'function' && (exact ? nameOf(n).trim() === label : nameOf(n).includes(label)))
      .sort((a, b) => nameOf(a).length - nameOf(b).length);

  return {
    tree,
    route: () => ref.getCurrentRoute()?.name ?? '',
    text: () => textOf(tree.root),
    see: label => textOf(tree.root).includes(label),
    expectRoute: name => expect(ref.getCurrentRoute()?.name).toBe(name),
    press: async (label, opts) => {
      const all = pressables(label, opts?.exact);
      if (!all.length) {
        throw new Error(`No pressable with text "${label}" on route ${ref.getCurrentRoute()?.name}`);
      }
      const min = nameOf(all[0]).length;
      const best = all.filter(n => nameOf(n).length === min).pop()!; // last = top of the stack
      if (best.props.disabled) {
        throw new Error(`"${label}" is disabled on route ${ref.getCurrentRoute()?.name}`);
      }
      await act(() => best.props.onPress({ nativeEvent: {} }));
    },
    type: async (placeholder, value) => {
      const inputs = tree.root.findAll(n => typeof n.props.onChangeText === 'function' && n.props.placeholder === placeholder);
      if (!inputs.length) {
        throw new Error(`No input with placeholder "${placeholder}" on route ${ref.getCurrentRoute()?.name}`);
      }
      await act(() => inputs[inputs.length - 1].props.onChangeText(value));
    },
    back: async () => act(() => ref.goBack()),
    wait: async ms => {
      await ReactTestRenderer.act(async () => {
        jest.advanceTimersByTime(ms);
        await settle();
      });
    },
    unmount: async () => act(() => tree.unmount()),
  };
}

/** Draws a stroke (not just a dot) on the open signature pad and confirms; the pad's PNG comes from the jest svg shim. */
export const sign = async (app: App) => {
  const pad = app.tree.root.findAll(n => typeof n.type === 'string' && typeof n.props.onMoveShouldSetResponder === 'function').pop()!;
  const event = (x: number, y: number, at: number) => ({
    nativeEvent: { locationX: x, locationY: y },
    touchHistory: { touchBank: [], numberActiveTouches: 0, indexOfSingleActiveTouch: -1, mostRecentTimeStamp: at },
  });
  await ReactTestRenderer.act(async () => {
    pad.props.onResponderGrant(event(4, 5, 0));
    pad.props.onResponderMove(event(40, 20, 1));
    pad.props.onResponderMove(event(80, 12, 2));
    await settle();
  });
  await app.press('Done', { exact: true });
};
