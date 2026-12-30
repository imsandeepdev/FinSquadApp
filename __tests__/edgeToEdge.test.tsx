/**
 * Android 15+ draws edge-to-edge: the phone's own buttons sit over the app (Motorola Edge 60 Fusion). A tab screen leaves that strip to
 * the tab bar (no white band above the bar); a screen outside the tabs keeps clear of the buttons itself.
 */
import React from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import ReactTestRenderer from 'react-test-renderer';
import { SafeAreaInsetsContext } from 'react-native-safe-area-context';
import { BottomTabBarHeightContext } from '@react-navigation/bottom-tabs';
import { StoryScreen } from '../src/common/components/StoryScreen';
import { TabBar } from '../src/agent/BottomTabs';
import { ThemeProvider } from '../src/common/utils/provider/themeProvider';

const BUTTONS = 48;

const bottomPadding = async (inTabs: boolean) => {
  const screen = (
    <ThemeProvider>
      <SafeAreaInsetsContext.Provider value={{ top: 24, bottom: BUTTONS, left: 0, right: 0 }}>
        <StoryScreen>
          <View testID="page" />
        </StoryScreen>
      </SafeAreaInsetsContext.Provider>
    </ThemeProvider>
  );
  let tree!: ReactTestRenderer.ReactTestRenderer;
  await ReactTestRenderer.act(async () => {
    tree = ReactTestRenderer.create(inTabs ? <BottomTabBarHeightContext.Provider value={64}>{screen}</BottomTabBarHeightContext.Provider> : screen);
  });
  const pads = tree.root.findAll(n => typeof n.type !== 'string' && [n.props.style].flat(3).some((s: any) => s?.paddingBottom === BUTTONS));
  tree.unmount();
  return pads.length > 0;
};

beforeEach(() => {
  jest.replaceProperty(Platform, 'OS', 'android');
});
afterEach(() => jest.restoreAllMocks());

test('Android: a tab screen does not pad for the system buttons (the tab bar does); other screens do', async () => {
  expect(await bottomPadding(true)).toBe(false);
  expect(await bottomPadding(false)).toBe(true);
});

test('Android: the tab bar keeps clear of the system buttons', async () => {
  const routes = ['Home', 'Customers', 'Centers', 'Collect', 'More'].map(name => ({ key: name, name }));
  let tree!: ReactTestRenderer.ReactTestRenderer;
  await ReactTestRenderer.act(async () => {
    tree = ReactTestRenderer.create(
      <ThemeProvider>
        <SafeAreaInsetsContext.Provider value={{ top: 24, bottom: BUTTONS, left: 0, right: 0 }}>
          <TabBar {...({ state: { index: 0, routes }, navigation: { emit: jest.fn(), navigate: jest.fn() } } as any)} />
        </SafeAreaInsetsContext.Provider>
      </ThemeProvider>,
    );
  });
  const bar = tree.root.findAll(n => n.props.accessibilityRole === 'tablist').pop()!;
  expect(StyleSheet.flatten(bar.props.style).paddingBottom).toBe(BUTTONS);
  await ReactTestRenderer.act(async () => tree.unmount());
});
