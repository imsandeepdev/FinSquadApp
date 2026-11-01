/**
 * @format
 */

import 'react-native-gesture-handler'; // must stay first (react-navigation stack)
import { AppRegistry } from 'react-native';
import App from './App';
import { name as appName } from './app.json';

AppRegistry.registerComponent(appName, () => App);
