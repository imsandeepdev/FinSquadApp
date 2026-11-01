/**
 * (React Native)
 * Sandeep Dev
 * sandeepdev00@gmail.com
 *
 * @format
 */

import { SafeAreaProvider } from 'react-native-safe-area-context';

import { ThemeProvider } from './src/utils/provider/themeProvider';
import { RoleProvider } from './src/utils/provider/roleProvider';
import { ToastProvider } from './src/utils/provider/toastProvider';
import { DialogProvider } from './src/utils/provider/dialogProvider';
import { KeyboardProvider } from './src/utils/provider/keyboardProvider';
import AppNavigator from './src/appNavigator';

function App() {
  return (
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
  );
}

export default App;
