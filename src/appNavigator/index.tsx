import React from 'react';
import {NavigationContainer} from '@react-navigation/native';
import {createStackNavigator, TransitionPresets} from '@react-navigation/stack';

import Splash from '../common/screens/Splash';
import Login from '../common/screens/Login';
import Register from '../common/screens/Register';
import BottomTabs from '../agent/BottomTabs';
import {navigationRef} from './navigationService';
import { NAVIGATE_NAME } from '../common/utils/const';
import { MFI_SCREENS, MFI_MODAL_ROUTES } from '../agent/routes';
import { STAFF_SCREENS } from '../staff/routes';
import StaffTabs from '../staff/StaffTabs';
import { STAFF_APP } from '../staff/nav';

const Stack = createStackNavigator();

const AppNavigator = () => {
  return (
    <NavigationContainer ref={navigationRef}>
      <Stack.Navigator
        initialRouteName={NAVIGATE_NAME.SPLASH}
        screenOptions={{
          headerShown: false,
          // One consistent slide-from-right on both platforms, with swipe-back.
          ...TransitionPresets.SlideFromRightIOS,
          gestureEnabled: true,
        }}>
        <Stack.Screen
          name={NAVIGATE_NAME.SPLASH}
          component={Splash}
          options={{gestureEnabled: false}}
        />
        <Stack.Screen name={NAVIGATE_NAME.LOGIN} component={Login} />
        <Stack.Screen name={NAVIGATE_NAME.REGISTER} component={Register} />
        <Stack.Screen name="MainApp" component={BottomTabs} />
        <Stack.Screen name={STAFF_APP} component={StaffTabs} />

        {/* Agent flow: src/agent/screens. The staff of the branch: src/staff/screens. */}
        {[...MFI_SCREENS, ...STAFF_SCREENS].map(({name, component}) => (
          <Stack.Screen
            key={name}
            name={name}
            component={component}
            options={MFI_MODAL_ROUTES.includes(name) ? TransitionPresets.ModalSlideFromBottomIOS : undefined}
          />
        ))}
      </Stack.Navigator>
    </NavigationContainer>
  );
};

export default AppNavigator;
