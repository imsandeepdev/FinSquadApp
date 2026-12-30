// The app sizes everything from the SCREEN size (src/common/res/responsiveSize). In a browser that is the monitor, which
// would make a 393 px phone window render at desktop scale. The phone window reports itself as the screen.
// Imported first by web-entry.js, so it runs before responsiveSize reads the dimensions.
import { Dimensions } from 'react-native-web';

Object.assign(Dimensions.get('screen'), { width: window.innerWidth, height: window.innerHeight });
