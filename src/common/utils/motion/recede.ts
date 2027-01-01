import { Animated } from 'react-native';
import { timing } from './index';

/** 0: the screen stands as it is; 1: a sheet is open over it and the screen steps back (App draws it smaller). */
export const recede = new Animated.Value(0);
/** The same step for the rounded corners, which the native driver cannot draw. */
export const recedeCorner = new Animated.Value(0);
let open = 0;
/** A sheet calls this when it opens (true) and when it closes (false); sheets over sheets are counted. */
export const setReceded = (on: boolean) => {
  open = Math.max(0, open + (on ? 1 : -1));
  timing(recede, open ? 1 : 0, { duration: 260 }).start();
  timing(recedeCorner, open ? 1 : 0, { duration: 260, native: false }).start();
};
