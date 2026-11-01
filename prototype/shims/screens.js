// react-native-screens for the browser: the navigators only need "inactive screens are hidden".
import React from 'react';
import { View } from 'react-native-web';

export const enableScreens = () => {};
export const enableFreeze = () => {};
export const screensEnabled = () => true;

export const ScreenContainer = ({ enabled, ...rest }) => <View {...rest} />;

export function Screen({ enabled = true, activityState, style, children, ...rest }) {
  const hidden = enabled && activityState === 0;
  return (
    <View {...rest} style={[style, hidden ? { display: 'none' } : null]}>
      {children}
    </View>
  );
}

export const FullWindowOverlay = View;
export const ScreenStack = View;
export const ScreenStackItem = View;
