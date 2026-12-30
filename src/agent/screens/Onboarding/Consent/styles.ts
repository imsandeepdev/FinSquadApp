import { StyleSheet } from 'react-native';
import { responsiveSize as rs } from '../../../../common/res';

export const styles = StyleSheet.create({
  langRow: { flexDirection: 'row', alignItems: 'center', gap: rs(8) },
  seg: { flex: 1 },
  consentRow: { flexDirection: 'row', alignItems: 'center', gap: rs(8), paddingVertical: rs(11), paddingLeft: rs(14), paddingRight: rs(6) },
  tick: { flex: 1 },
  chevron: { width: rs(36), height: rs(36), alignItems: 'center', justifyContent: 'center' },
  text: { paddingHorizontal: rs(14), paddingBottom: rs(12), paddingLeft: rs(50) },
  note: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: rs(6) },
  otpHead: { gap: rs(2) },
  otp: { marginTop: rs(12) },
  success: { alignItems: 'center', marginTop: rs(4) },
  resend: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: rs(12) },
  resendOff: { opacity: 0.4 },
  link: { textDecorationLine: 'underline' },
  error: { flexDirection: 'row', alignItems: 'center', gap: rs(6), marginTop: rs(10) },
  errorText: { flex: 1 },
});
