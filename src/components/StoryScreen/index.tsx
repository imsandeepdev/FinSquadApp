import React, { ReactNode, useContext, useEffect, useState } from 'react';
import {
  StatusBar,
  KeyboardAvoidingView,
  Platform,
  View,
  ViewStyle,
  StatusBarStyle,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { BottomTabBarHeightContext } from '@react-navigation/bottom-tabs';
import { showNavigationBar } from 'react-native-navigation-bar-color';

import { getStyles } from './styles';
import { AppLoader } from '../AppLoader';
import { useTheme } from '../../utils/provider/themeProvider';
import { useKeyboard } from '../../utils/provider/keyboardProvider';

interface StoryScreenProps {
  children?: ReactNode;
  statusBarStyle?: StatusBarStyle;
  statusBarBackgroundColor?: string;
  statusBarIosStyle?: ViewStyle;
  loading?: boolean;
  bottomBarIosStyle?: ViewStyle;
  androidBottomIntense?: boolean;
}

export const StoryScreen: React.FC<StoryScreenProps> = ({
  children,
  statusBarStyle = 'light-content',
  statusBarBackgroundColor,
  statusBarIosStyle,
  loading = false,
  bottomBarIosStyle,
  androidBottomIntense = true,
}) => {
  const insets = useSafeAreaInsets();
  // A tab screen: the tab bar below it keeps clear of the phone's own buttons, so this screen must not pad again (it showed as a strip).
  const inTabs = useContext(BottomTabBarHeightContext) !== undefined;
  const { theme: { themeColor } } = useTheme();
  const Styles = getStyles(themeColor);
  const { visible: keyboardUp, height: keyboardHeight } = useKeyboard();

  // Android: `adjustResize` shrinks the window on most phones, but not when the OS draws
  // edge-to-edge (Android 15+). Compare the content height with and without the keyboard and
  // pad by hand only if it did not shrink, so the two never add up.
  const [fullHeight, setFullHeight] = useState(0);
  const [shownHeight, setShownHeight] = useState(0);
  const manualPad =
    Platform.OS === 'android' && keyboardUp && fullHeight > 0 && shownHeight >= fullHeight - 8 ? keyboardHeight : 0;

  useEffect(() => {
    showNavigationBar();
  }, []);

  return (
    <>
      {/* STATUS BAR */}
      <StatusBar
        barStyle={statusBarStyle}
        backgroundColor={statusBarBackgroundColor}
        translucent={false}
      />

      {/* TOP SAFE AREA (iOS notch / Android status bar) */}
      <SafeAreaView
        edges={['top']}
        style={[Styles.statusBar, statusBarIosStyle]}
      />

      {/* MAIN CONTENT AREA */}
      <SafeAreaView
        edges={['left', 'right']}
        style={[
          Styles.mainContainer,
          Platform.OS === 'android' && androidBottomIntense && !inTabs
            ? { paddingBottom: insets.bottom }
            : null,
        ]}
      >
        {/* iOS → KeyboardAvoidingView | Android → Normal View */}
        {Platform.OS === 'ios' ? (
          <KeyboardAvoidingView
            style={Styles.root}
            behavior="padding"
            keyboardVerticalOffset={insets.top}
          >
            {children}
          </KeyboardAvoidingView>
        ) : (
          <View
            style={[Styles.root, manualPad ? { paddingBottom: manualPad } : null]}
            onLayout={e => {
              const h = e.nativeEvent.layout.height;
              setShownHeight(h);
              if (!keyboardUp) {
                setFullHeight(h);
              }
            }}>
            {children}
          </View>
        )}
      </SafeAreaView>

      {/* LOADING OVERLAY */}
      {loading && (
        <AppLoader
          visible
          heading="Loading..."
          topTitle="Please wait"
          activityIndicator
        />
      )}

      {/* iOS BOTTOM SAFE AREA (home indicator) */}
      {Platform.OS === 'ios' && bottomBarIosStyle && (
        <SafeAreaView
          edges={['bottom']}
          style={[Styles.bottomBar, bottomBarIosStyle]}
        />
      )}
    </>
  );
};
