import { StyleSheet } from 'react-native';
import { responsiveSize as rs } from '../../../../common/res';

export const styles = StyleSheet.create({
  consent: { padding: rs(11), paddingHorizontal: rs(14) },
  // The input adds its own 12px top margin on top of the screen's 12px gap.
  field: { marginTop: -rs(12) },
  person: { flexDirection: 'row', alignItems: 'flex-start', gap: rs(12) },
  personText: { flex: 1, gap: rs(2) },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: rs(6) },
  footnote: { flexDirection: 'row', alignItems: 'flex-start', gap: rs(6) },
  footnoteText: { flex: 1 },
  otpHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: rs(8), marginBottom: rs(10) },
  otpLabel: { fontWeight: '500' },
  success: { alignItems: 'center', marginTop: rs(4) },
  error: { flexDirection: 'row', alignItems: 'center', gap: rs(6), marginTop: rs(10) },
  errorText: { flex: 1 },
  link: { textDecorationLine: 'underline' },
});
