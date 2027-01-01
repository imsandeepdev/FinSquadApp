import React from 'react';
import { Keyboard } from 'react-native';
import ReactTestRenderer from 'react-test-renderer';
import { KeyboardProvider, useKeyboard } from '../src/common/utils/provider/keyboardProvider';
import { fake, launch } from './helpers/flow';
import { TextInput } from 'react-native';
import OtpInput from '../src/common/components/OtpInput';
import { ThemeProvider } from '../src/common/utils/provider/themeProvider';

jest.useFakeTimers();

// The real Keyboard has no public emitter, so capture the handlers the provider registers and call them.
const handlers: Record<string, ((e: object) => void)[]> = {};
beforeEach(() => {
  Object.keys(handlers).forEach(k => delete handlers[k]);
  jest.spyOn(Keyboard, 'addListener').mockImplementation(((name: string, h: (e: object) => void) => {
    (handlers[name] ||= []).push(h);
    return { remove: () => (handlers[name] = handlers[name].filter(x => x !== h)) };
  }) as any);
});
afterEach(() => jest.restoreAllMocks());
const emit = (event: string, payload: object) =>
  ReactTestRenderer.act(async () => {
    (handlers[event] ?? []).forEach(h => h(payload));
  });
const show = (height = 300) => emit('keyboardWillShow', { endCoordinates: { height } });
const hide = () => emit('keyboardWillHide', {});

describe('KeyboardProvider', () => {
  test('tells every screen whether the keyboard is up and how tall it is', async () => {
    let seen = { visible: false, height: 0 };
    const Probe = () => {
      const k = useKeyboard();
      seen = { visible: k.visible, height: k.height };
      return null;
    };
    let tree!: ReactTestRenderer.ReactTestRenderer;
    await ReactTestRenderer.act(async () => {
      tree = ReactTestRenderer.create(
        <KeyboardProvider>
          <Probe />
        </KeyboardProvider>,
      );
    });
    expect(seen).toEqual({ visible: false, height: 0 });
    await show(291);
    expect(seen).toEqual({ visible: true, height: 291 });
    await hide();
    expect(seen).toEqual({ visible: false, height: 0 });
    await ReactTestRenderer.act(async () => tree.unmount());
  });

  test('without a provider a screen simply sees "no keyboard" instead of crashing', async () => {
    let seen: boolean | undefined;
    const Probe = () => {
      seen = useKeyboard().visible;
      return null;
    };
    await ReactTestRenderer.act(async () => {
      ReactTestRenderer.create(<Probe />);
    });
    expect(seen).toBe(false);
  });
});

describe('Login with the keyboard', () => {
  test('the hero shrinks to the brand bar while typing, so the form keeps the room; it returns after', async () => {
    const app = await launch('Login');
    expect(app.see('Welcome back')).toBe(true);
    expect(app.see('One phone for one person')).toBe(true);

    await show();
    expect(app.see('Welcome back')).toBe(false);
    expect(app.see('One phone for one person')).toBe(false);
    expect(app.see('LOANSETU') || app.see('Branch app')).toBe(true); // brand stays
    await app.type('Staff ID, for example EMP0019', 'EMP'); // the form is still there and usable

    await hide();
    expect(app.see('Welcome back')).toBe(true);
    await app.unmount();
  });

  test('typing and the "Log in" key still work with the keyboard up (it dismisses on submit)', async () => {
    const dismiss = jest.spyOn(Keyboard, 'dismiss').mockImplementation(() => {});
    const app = await launch('Login');
    await show();
    await app.type('Staff ID, for example EMP0019', fake.AGENT.staffId);
    await app.type('Password', fake.AGENT.password);
    await app.press('Log in', { exact: true });
    expect(dismiss).toHaveBeenCalled();
    app.expectRoute('Home');
    dismiss.mockRestore();
    await app.unmount();
  });
});

test('the OTP boxes tell the screen when they get focus (it scrolls them above the keyboard) and show a cursor', async () => {
  let tick = -1;
  const Probe = () => { tick = useKeyboard().focusTick; return null; };
  let tree!: ReactTestRenderer.ReactTestRenderer;
  await ReactTestRenderer.act(async () => {
    tree = ReactTestRenderer.create(<ThemeProvider><KeyboardProvider><Probe /><OtpInput value="" onChange={() => undefined} /></KeyboardProvider></ThemeProvider>);
  });
  const before = tick;
  await ReactTestRenderer.act(async () => tree.root.findByType(TextInput).props.onFocus());
  expect(tick).toBe(before + 1);
  // The hidden input has no visible cursor: the active box shows one while it has focus, and only then.
  const cursors = () => tree.root.findAll(n => n.props.testID === 'otp-cursor' && typeof n.type === 'string').length;
  expect(cursors()).toBe(1);
  await ReactTestRenderer.act(async () => tree.root.findByType(TextInput).props.onBlur());
  expect(cursors()).toBe(0);
  await ReactTestRenderer.act(async () => tree.unmount());
});

test('after a wrong OTP the person is not stuck: the keyboard comes back and the next digit starts a new OTP', async () => {
  const onChange = jest.fn();
  let tree!: ReactTestRenderer.ReactTestRenderer;
  // The jest TextInput has its own focus(): watch that one.
  const focus = jest.spyOn(TextInput.prototype as any, 'focus').mockImplementation(() => undefined);
  const draw = (state: 'default' | 'error', value: string) => (
    <ThemeProvider><KeyboardProvider><OtpInput value={value} onChange={onChange} state={state} /></KeyboardProvider></ThemeProvider>
  );
  await ReactTestRenderer.act(async () => {
    tree = ReactTestRenderer.create(draw('default', '123458'));
  });
  const input = () => tree.root.findByType(TextInput);
  expect(input().props.maxLength).toBe(6);
  // Full boxes, not wrong: a seventh digit is not taken.
  await ReactTestRenderer.act(async () => input().props.onChangeText('1234589'));
  expect(onChange).toHaveBeenLastCalledWith('123458');

  await ReactTestRenderer.act(async () => tree.update(draw('error', '123458')));
  expect(focus).toHaveBeenCalled(); // the keyboard is back without a tap
  expect(input().props.maxLength).toBeGreaterThan(6);
  await ReactTestRenderer.act(async () => input().props.onChangeText('1234589')); // she types 9 after the wrong OTP
  expect(onChange).toHaveBeenLastCalledWith('9');
  await ReactTestRenderer.act(async () => input().props.onChangeText('12345')); // delete still deletes one
  expect(onChange).toHaveBeenLastCalledWith('12345');
  await ReactTestRenderer.act(async () => input().props.onChangeText('654321')); // an SMS-filled OTP replaces all six
  expect(onChange).toHaveBeenLastCalledWith('654321');
  focus.mockRestore();
  await ReactTestRenderer.act(async () => tree.unmount());
});
