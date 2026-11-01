import React from 'react';
import { Keyboard } from 'react-native';
import ReactTestRenderer from 'react-test-renderer';
import { KeyboardProvider, useKeyboard } from '../src/utils/provider/keyboardProvider';
import { launch } from './helpers/flow';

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
    expect(app.see('Device-bound')).toBe(true);

    await show();
    expect(app.see('Welcome back')).toBe(false);
    expect(app.see('Device-bound')).toBe(false);
    expect(app.see('LOANSETU') || app.see('Agent app')).toBe(true); // brand stays
    await app.type('name@loansetu.in', 'a@b.in'); // the form is still there and usable

    await hide();
    expect(app.see('Welcome back')).toBe(true);
    await app.unmount();
  });

  test('typing and the "Log in" key still work with the keyboard up (it dismisses on submit)', async () => {
    const dismiss = jest.spyOn(Keyboard, 'dismiss').mockImplementation(() => {});
    const app = await launch('Login');
    await show();
    await app.type('name@loansetu.in', 'simran@loansetu.in');
    await app.type('Password', 'secret1');
    await app.press('Log in', { exact: true });
    expect(dismiss).toHaveBeenCalled();
    await app.wait(800);
    app.expectRoute('Home');
    dismiss.mockRestore();
    await app.unmount();
  });
});
