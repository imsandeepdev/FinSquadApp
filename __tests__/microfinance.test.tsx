/**
 * Smoke test: every microfinance screen (and tab) renders without throwing,
 * in both themes, with no route params.
 */
import React from 'react';
import { View } from 'react-native';
import ReactTestRenderer from 'react-test-renderer';
import { NavigationContainer } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';

import { ThemeProvider, useTheme } from '../src/common/utils/provider/themeProvider';
import { keepPending } from '../src/reduxSaga/Config';
import { PHONE_KNOWN } from '../src/reduxSaga/Helper/auth/authHelper';
import { RoleProvider } from '../src/common/utils/provider/roleProvider';
import { MFI_SCREENS } from '../src/agent/routes';
import BottomTabs from '../src/agent/BottomTabs';
import Splash from '../src/common/screens/Splash';
import Login from '../src/common/screens/Login';
import { Provider } from 'react-redux';
import { store } from '../src/reduxSaga/Store';
import { fake, settle } from './helpers/flow';

const Stack = createStackNavigator();

/** Splash replaces itself with Login; the stand-in keeps that hand-over from logging "not handled". */
const NextScreen = () => <View />;

let toggle: () => void = () => {};
const ThemeSpy = () => {
  toggle = useTheme().toggleTheme;
  return null;
};

// A phone that was used before: Splash goes to Login (this file's navigator has no Register screen).
beforeAll(() => keepPending(PHONE_KNOWN, true));

const render = async (name: string, Component: React.ComponentType<any>) => {
  let tree!: ReactTestRenderer.ReactTestRenderer;
  fake.reset();
  fake.install();
  await ReactTestRenderer.act(async () => {
    tree = ReactTestRenderer.create(
      <Provider store={store}>
      <ThemeProvider>
        <ThemeSpy />
        
          <RoleProvider>
            <NavigationContainer>
              <Stack.Navigator screenOptions={{ headerShown: false, animation: 'none' }}>
                <Stack.Screen name={name} component={Component} />
                {name === 'Splash' ? <Stack.Screen name="Login" component={NextScreen} /> : null}
                {name === 'Splash' ? <Stack.Screen name="MainApp" component={NextScreen} /> : null}
              </Stack.Navigator>
            </NavigationContainer>
          </RoleProvider>
        
      </ThemeProvider>
      </Provider>,
    );
    await settle();
  });
  return tree;
};

describe('microfinance screens', () => {
  test.each([...MFI_SCREENS.map(s => [s.name, s.component] as const), ['Splash', Splash] as const, ['Login', Login] as const])('%s renders (light + dark)', async (name, Component) => {
    const errors = jest.spyOn(console, 'error').mockImplementation(() => {});
    const tree = await render(name, Component);
    expect(tree.toJSON()).not.toBeNull();
    await ReactTestRenderer.act(async () => toggle());
    expect(tree.toJSON()).not.toBeNull();
    await ReactTestRenderer.act(async () => tree.unmount());
    // React warnings (duplicate keys, bad props, setState on unmounted...) are bugs.
    expect(errors.mock.calls.map(c => String(c[0]).slice(0, 200))).toEqual([]);
    errors.mockRestore();
  });

  test('tab shell renders', async () => {
    const tree = await render('MainApp', BottomTabs);
    expect(tree.toJSON()).not.toBeNull();
    await ReactTestRenderer.act(async () => tree.unmount());
  });
});
