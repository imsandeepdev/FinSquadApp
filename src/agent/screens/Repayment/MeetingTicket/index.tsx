import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { AppText, StatusChip } from '../../../../common/components';
import { responsiveSize as rs } from '../../../../common/res';
import { ThemeColorType } from '../../../../common/res/colors/theme.types';
import { formatMoney } from '../../../../common/utils/format';
import { useTheme } from '../../../../common/utils/provider/themeProvider';
import { MeetingTicket as Ticket, ThreeAmounts } from '../../../../reduxSaga/Helper/collect/collectHelper';

/**
 * The three amounts of a meeting, a group or a member: To collect, Received, Left (without the old overdue, which is its own line).
 * `none`: no loan runs, so it says that and writes no ₹0.
 */
export const AmountBoxes: React.FC<{ amounts: ThreeAmounts; today: boolean; onInk?: boolean }> = ({ amounts, today, onInk }) => {
  const { theme: { themeColor: c } } = useTheme();
  const s = getStyles(c);
  if (amounts.none) return <AppText variant="xs" tone={onInk ? 'inverse' : 'muted'}>No loan yet, nothing to collect</AppText>;
  // Left: red for today's meeting, yellow for a later day, plain at 0. Received: green once something came.
  const left = amounts.left > 0 ? c.tone[today ? 'danger' : 'warning'] : null;
  const got = amounts.received > 0 ? c.tone.success : null;
  const cells = [
    { label: 'To collect', value: amounts.toCollect, tone: null },
    { label: 'Received', value: amounts.received, tone: got },
    { label: 'Left', value: amounts.left, tone: left },
  ];
  return (
    <View style={s.boxes}>
      {cells.map(cell => (
        <View key={cell.label} style={[s.box, { backgroundColor: onInk ? c.white : cell.tone?.bg ?? c.surface3 }]}>
          <AppText variant="caption" numberOfLines={1} style={{ color: onInk ? c.primaryLightText : cell.tone?.fg ?? c.primaryLightText }}>{cell.label}</AppText>
          <AppText variant="sm" bold num numberOfLines={1} adjustsFontSizeToFit style={{ color: onInk ? (cell.label === 'Left' ? c.appColor : c.primaryText) : cell.tone?.fg ?? c.primaryText }}>{formatMoney(cell.value)}</AppText>
        </View>
      ))}
    </View>
  );
};

/** One meeting: time and badge, the center, who paid and came, and the three amounts. The running one is in the brand colour. */
const MeetingTicket: React.FC<{ ticket: Ticket; onPress: () => void; wide?: boolean }> = ({ ticket: t, onPress, wide }) => {
  const { theme: { themeColor: c } } = useTheme();
  const s = getStyles(c);
  const ink = t.running;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${t.name}, ${t.badge}`}
      onPress={onPress}
      style={({ pressed }) => [s.ticket, wide && s.wide, ink && { backgroundColor: c.appColor, borderColor: c.appColor }, pressed && { opacity: 0.9 }]}>
      <View style={s.head}>
        <AppText variant="sm" bold num tone={ink ? 'inverse' : 'default'}>{t.time}</AppText>
        {t.collected ? <StatusChip size="sm" label="Collected" tone="success" icon="check" /> : <StatusChip size="sm" keepCase label={t.badge} tone={ink ? 'danger' : 'neutral'} />}
      </View>
      <AppText variant="h" numberOfLines={1} tone={ink ? 'inverse' : 'default'}>{t.name}</AppText>
      <AppText variant="xs" num numberOfLines={1} tone={ink ? 'inverse' : 'muted'}>{t.sub}</AppText>
      <View style={[s.cut, { borderColor: ink ? c.white : c.borderStrong }]} />
      <AmountBoxes amounts={t.amounts} today={t.today} onInk={ink} />
    </Pressable>
  );
};

const getStyles = (c: ThemeColorType) =>
  StyleSheet.create({
    ticket: { width: rs(272), gap: rs(6), padding: rs(14), borderRadius: rs(18), borderWidth: 1, borderColor: c.borderColor, backgroundColor: c.cardColor },
    wide: { width: undefined, alignSelf: 'stretch' },
    head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: rs(8) },
    cut: { borderTopWidth: 1, borderStyle: 'dashed', marginVertical: rs(4), opacity: 0.6 },
    boxes: { flexDirection: 'row', gap: rs(6) },
    box: { flex: 1, gap: rs(2), paddingVertical: rs(8), paddingHorizontal: rs(8), borderRadius: rs(12) },
  });

export default MeetingTicket;
