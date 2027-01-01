/**
 * (React Native)
 * Sandeep Dev
 * sandeepdev00@gmail.com
 *
 * @format
 */

import { Animated, StyleSheet, View } from 'react-native';
import { Provider } from 'react-redux';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { ThemeProvider } from './src/common/utils/provider/themeProvider';
import { RoleProvider } from './src/common/utils/provider/roleProvider';
import { ToastProvider } from './src/common/utils/provider/toastProvider';
import { DialogProvider } from './src/common/utils/provider/dialogProvider';
import { KeyboardProvider } from './src/common/utils/provider/keyboardProvider';
import { recede, recedeCorner } from './src/common/utils/motion/recede';
import AppNavigator from './src/appNavigator';
import { store } from './src/reduxSaga/Store';

function App() {
  return (
    <Provider store={store}>
      <SafeAreaProvider>
        <ThemeProvider>
          <RoleProvider>
            <ToastProvider>
              <DialogProvider>
                <KeyboardProvider>
                  {/* A sheet that opens makes the screen behind step back to 0.92; the sheet dims it. */}
                  <View style={styles.back}>
                    <Animated.View style={[styles.front, { transform: [{ scale: recede.interpolate({ inputRange: [0, 1], outputRange: [1, 0.92] }) }] }]}>
                      <Animated.View style={[styles.front, styles.clip, { borderRadius: recedeCorner.interpolate({ inputRange: [0, 1], outputRange: [0, 28] }) }]}>
                        <AppNavigator />
                      </Animated.View>
                    </Animated.View>
                  </View>
                </KeyboardProvider>
              </DialogProvider>
            </ToastProvider>
          </RoleProvider>
        </ThemeProvider>
      </SafeAreaProvider>
    </Provider>
  );
}

const styles = StyleSheet.create({ back: { flex: 1, backgroundColor: '#000000' }, front: { flex: 1 }, clip: { overflow: 'hidden' } });

export default App;
