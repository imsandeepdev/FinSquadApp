/**
 * (React Native)
 * Sandeep Dev
 * sandeepdev00@gmail.com
 *
 * @format
 */

import { Provider } from 'react-redux';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { ThemeProvider } from './src/common/utils/provider/themeProvider';
import { RoleProvider } from './src/common/utils/provider/roleProvider';
import { ToastProvider } from './src/common/utils/provider/toastProvider';
import { DialogProvider } from './src/common/utils/provider/dialogProvider';
import { KeyboardProvider } from './src/common/utils/provider/keyboardProvider';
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
                  <AppNavigator />
                </KeyboardProvider>
              </DialogProvider>
            </ToastProvider>
          </RoleProvider>
        </ThemeProvider>
      </SafeAreaProvider>
    </Provider>
  );
}

export default App;
