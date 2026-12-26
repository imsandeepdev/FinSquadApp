import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { Keyboard, KeyboardEvent, Platform } from 'react-native';

interface KeyboardContextProps {
  /** The on-screen keyboard is up. */
  visible: boolean;
  /** Its height in px (0 when hidden). */
  height: number;
  dismiss: () => void;
  /** Bumps whenever an input gains focus, so a screen can scroll the focused field into view. */
  focusTick: number;
  notifyFocus: () => void;
}

// No provider (isolated screens, tests) = "keyboard never shows", never a crash.
const KeyboardContext = createContext<KeyboardContextProps>({
  visible: false,
  height: 0,
  dismiss: () => Keyboard.dismiss(),
  focusTick: 0,
  notifyFocus: () => {},
});

/**
 * One place that knows about the keyboard. Screens read it instead of each wiring listeners:
 *   - ScreenLayout scrolls the focused field into view,
 *   - ActionBar drops the home-indicator gap while the keyboard covers it,
 *   - StoryScreen pads the bottom on Android phones that do not resize the window,
 *   - Login collapses its hero.
 */
export const KeyboardProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState({ visible: false, height: 0 });
  const [focusTick, setFocusTick] = useState(0);

  useEffect(() => {
    // iOS announces early (matches the keyboard animation); Android only has the "Did" events.
    const show = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hide = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';
    const subs = [
      Keyboard.addListener(show, (e: KeyboardEvent) => setState({ visible: true, height: e.endCoordinates?.height ?? 0 })),
      Keyboard.addListener(hide, () => setState({ visible: false, height: 0 })),
      // Predictive bar / emoji keyboard changes the height while it is already up.
      Keyboard.addListener('keyboardDidChangeFrame', (e: KeyboardEvent) =>
        setState(s => (s.visible && e.endCoordinates?.height ? { visible: true, height: e.endCoordinates.height } : s)),
      ),
    ];
    return () => subs.forEach(s => s.remove());
  }, []);

  const notifyFocus = useCallback(() => setFocusTick(t => t + 1), []);
  const value = useMemo(
    () => ({ ...state, dismiss: () => Keyboard.dismiss(), focusTick, notifyFocus }),
    [state, focusTick, notifyFocus],
  );
  return <KeyboardContext.Provider value={value}>{children}</KeyboardContext.Provider>;
};

export const useKeyboard = () => useContext(KeyboardContext);
