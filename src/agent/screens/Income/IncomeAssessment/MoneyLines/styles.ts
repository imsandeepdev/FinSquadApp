import { StyleSheet } from 'react-native';
import { responsiveSize as rs } from '../../../../../common/res';
import { ThemeColorType } from '../../../../../common/res/colors/theme.types';

export const getStyles = (c: ThemeColorType) =>
  StyleSheet.create({
    row: { paddingVertical: rs(6), gap: rs(2) },
    rowDivider: { borderTopWidth: 1, borderTopColor: c.borderSubtle },
    main: { flexDirection: 'row', alignItems: 'center', gap: rs(8) },
    label: { flex: 1.1 },
    box: {
      flex: 1.1,
      flexDirection: 'row',
      alignItems: 'center',
      height: rs(38),
      paddingHorizontal: rs(10),
      borderRadius: rs(8),
      borderWidth: 1,
      borderColor: c.borderInput,
      backgroundColor: c.cardColor,
    },
    boxFocused: { borderColor: c.ink, borderWidth: 1.5 },
    boxError: { borderColor: c.tone.danger.solid },
    boxReadOnly: { backgroundColor: c.surface3, borderColor: c.borderColor },
    prefix: { color: c.textMuted, fontSize: rs(14), marginRight: rs(6) },
    input: {
      flex: 1,
      padding: 0,
      textAlign: 'right',
      fontSize: rs(15),
      fontWeight: '500',
      color: c.primaryText,
      fontVariant: ['tabular-nums'],
    },
    unit: { flex: 0.9 },
    grow: { flex: 1 },
    totalStrip: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: rs(12),
      paddingHorizontal: rs(14),
      paddingVertical: rs(12),
      borderBottomLeftRadius: rs(11),
      borderBottomRightRadius: rs(11),
    },
  });
