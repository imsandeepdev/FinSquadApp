import { StyleSheet } from 'react-native';
import { responsiveSize as rs } from '../../../../common/res';

export const styles = StyleSheet.create({
  otpHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: rs(8), marginBottom: rs(10) },
  resend: { textDecorationLine: 'underline' },
});
