import { StyleSheet } from 'react-native';
import { responsiveSize as rs } from '../../res';

/** Type scale from the design kit (mobile). System font; CAPS labels = uppercase + tracking. */
export const variantStyles = StyleSheet.create({
  display: { fontSize: rs(30), lineHeight: rs(36), fontWeight: '700', letterSpacing: -0.4 },
  title: { fontSize: rs(26), lineHeight: rs(32), fontWeight: '700', letterSpacing: -0.3 },
  h: { fontSize: rs(18), lineHeight: rs(22), fontWeight: '700' },
  h2: { fontSize: rs(16), lineHeight: rs(22), fontWeight: '600' },
  body: { fontSize: rs(15), lineHeight: rs(22), fontWeight: '400' },
  sm: { fontSize: rs(14), lineHeight: rs(20), fontWeight: '400' },
  xs: { fontSize: rs(13), lineHeight: rs(18), fontWeight: '400' },
  caption: { fontSize: rs(12), lineHeight: rs(16), fontWeight: '400' },
  caps: {
    fontSize: rs(11),
    lineHeight: rs(14),
    fontWeight: '700',
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
});
