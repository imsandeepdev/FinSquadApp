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

import { ThemeProvider } from '../../src/utils/provider/themeProvider';
import { RoleProvider } from '../../src/utils/provider/roleProvider';
import { ToastProvider } from '../../src/utils/provider/toastProvider';
import { DialogProvider } from '../../src/utils/provider/dialogProvider';
import { KeyboardProvider } from '../../src/utils/provider/keyboardProvider';
import { MFI_SCREENS } from '../../src/appNavigator/microfinanceRoutes';
import BottomTabs from '../../src/components/BottomTabs';
import Splash from '../../src/screens/Splash';
import Login from '../../src/screens/Login';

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

export async function launch(initial: string = 'MainApp', params?: object): Promise<App> {
  const ref = createNavigationContainerRef<any>();
  let tree!: ReactTestRenderer.ReactTestRenderer;
  await ReactTestRenderer.act(async () => {
    tree = ReactTestRenderer.create(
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
                  {MFI_SCREENS.map(s => (
                    <Stack.Screen key={s.name} name={s.name} component={s.component} initialParams={s.name === initial ? params : undefined} />
                  ))}
                </Stack.Navigator>
              </NavigationContainer>
              </KeyboardProvider>
             </DialogProvider>
            </ToastProvider>
          </RoleProvider>
        
      </ThemeProvider>,
    );
  });

  // The handler's own promise is NOT awaited: a handler that opens a confirm dialog only settles after the
  // user answers, so awaiting it would deadlock the test. act() still flushes the resulting updates.
  const act = (fn: () => unknown) => ReactTestRenderer.act(async () => { fn(); });
  const pressables = (label: string, exact?: boolean) =>
    tree.root
      .findAll(n => typeof n.props.onPress === 'function' && (exact ? textOf(n).trim() === label : textOf(n).includes(label)))
      .sort((a, b) => textOf(a).length - textOf(b).length);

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
      const min = textOf(all[0]).length;
      const best = all.filter(n => textOf(n).length === min).pop()!; // last = top of the stack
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
      });
    },
    unmount: async () => act(() => tree.unmount()),
  };
}
