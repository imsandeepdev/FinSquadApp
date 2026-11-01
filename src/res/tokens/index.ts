import { Dimensions } from 'react-native';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

/**
 * Device / layout config for the mobile app.
 * Use `isTablet` to branch layout (e.g. columns, max content width)
 * instead of hardcoding breakpoints per screen.
 */
export const isTablet = Math.min(SCREEN_WIDTH, SCREEN_HEIGHT) >= 600;

export const SCREEN = {
  width: SCREEN_WIDTH,
  height: SCREEN_HEIGHT,
};
