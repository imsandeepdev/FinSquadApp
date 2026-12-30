// Browser entry: mounts the real App (../App.tsx), the same component index.js registers on the phone.
import './shims/screen-size';
import { AppRegistry } from 'react-native-web';
import App from '../App';
import { navigationRef } from '../src/appNavigator/navigationService';
import { MFI_ROUTES } from '../src/common/utils/const';

// The page around the phone (screen picker, test scripts) may open a screen directly.
window.__nav = navigationRef;
window.__routes = MFI_ROUTES;

AppRegistry.registerComponent('FinSquadApp', () => App);
AppRegistry.runApplication('FinSquadApp', { rootTag: document.getElementById('root') });
