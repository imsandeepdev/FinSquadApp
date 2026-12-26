// react-native-safe-area-context for the browser: the host page tells us the phone's insets
// (window.__INSETS__ = {top, bottom, left, right}); inside the frame they are the iPhone's notch and home bar.
import React, { createContext, useContext, useMemo } from 'react';
import { View } from 'react-native-web';

const read = () => {
  const i = (typeof window !== 'undefined' && window.__INSETS__) || {};
  return { top: i.top || 0, bottom: i.bottom || 0, left: i.left || 0, right: i.right || 0 };
};
const frameOf = () => ({ x: 0, y: 0, width: window.innerWidth, height: window.innerHeight });

export const SafeAreaInsetsContext = createContext(null);
export const SafeAreaFrameContext = createContext(null);

export const initialWindowMetrics = { insets: read(), frame: frameOf() };

export function SafeAreaProvider({ children, style }) {
  const insets = useMemo(read, []);
  const frame = useMemo(frameOf, []);
  return (
    <SafeAreaFrameContext.Provider value={frame}>
      <SafeAreaInsetsContext.Provider value={insets}>
        <View style={[{ flex: 1 }, style]}>{children}</View>
      </SafeAreaInsetsContext.Provider>
    </SafeAreaFrameContext.Provider>
  );
}

export const SafeAreaConsumer = SafeAreaInsetsContext.Consumer;
export const useSafeAreaInsets = () => useContext(SafeAreaInsetsContext) || read();
export const useSafeAreaFrame = () => useContext(SafeAreaFrameContext) || frameOf();

export function SafeAreaView({ edges = ['top', 'right', 'bottom', 'left'], style, ...rest }) {
  const insets = useSafeAreaInsets();
  const pad = {};
  edges.forEach(e => {
    pad[`padding${e[0].toUpperCase()}${e.slice(1)}`] = insets[e];
  });
  return <View {...rest} style={[style, pad]} />;
}
