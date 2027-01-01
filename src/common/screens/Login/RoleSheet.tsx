import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { AppIcon, AppText, BottomSheet } from '../../components';
import { responsiveSize as rs } from '../../res';
import { ThemeColorType, ToneName } from '../../res/colors/theme.types';
import { useTheme } from '../../utils/provider/themeProvider';
import { LOGIN_ROLES } from './const';

/** The small line over "Log in": who logs in, and the way to change it. `wrong`: the server gave another role. */
export const RolePill: React.FC<{ role: string; wrong?: boolean; onPress: () => void }> = ({ role, wrong, onPress }) => {
  const { theme: { themeColor: c } } = useTheme();
  const s = getStyles(c);
  const icon = LOGIN_ROLES.find(r => r.label === role)?.icon ?? 'user';
  return (
    <View style={s.pillRow}>
      <Pressable
        style={({ pressed }) => [s.pill, wrong && { borderColor: c.tone.danger.border, backgroundColor: c.tone.danger.bg }, pressed && s.pillDown]}
        hitSlop={8}
        accessibilityRole="button"
        accessibilityLabel={`Role: ${role}. Change`}
        onPress={onPress}>
        <View style={[s.pillIcon, { backgroundColor: wrong ? c.tone.danger.solid : c.appColor }]}><AppIcon name={icon} size={12} color={c.white} /></View>
        <AppText variant="caption" tone="muted">Logging in as</AppText>
        <AppText variant="caption" bold style={wrong ? { color: c.tone.danger.fg } : undefined}>{role}</AppText>
        <AppIcon name="chevDown" size={13} color={c.textMuted} />
      </Pressable>
    </View>
  );
};

/** A soft colour for each role's icon, in turn: the cards are told apart at a glance. */
const TONES: ToneName[] = ['danger', 'info', 'review', 'success', 'warning', 'info', 'review', 'success'];

/** The roles, from the bottom, as a grid of rounded cards: one tap chooses and closes. The chosen one is the dark card with the tick. */
const RoleSheet: React.FC<{ visible: boolean; value: string; onSelect: (role: string) => void; onClose: () => void }> = ({ visible, value, onSelect, onClose }) => {
  const { theme: { themeColor: c } } = useTheme();
  const s = getStyles(c);
  return (
    <BottomSheet visible={visible} onClose={onClose} title="Choose your role">
      <AppText variant="sm" tone="muted">The role you have on the LoanSetu panel.</AppText>
      <View style={s.grid}>
        {LOGIN_ROLES.map((r, n) => {
          const on = r.label === value;
          const tone = c.tone[TONES[n % TONES.length]];
          return (
            <Pressable
              key={r.label}
              style={({ pressed }) => [s.card, on && s.cardOn, pressed && s.pressed]}
              accessibilityRole="radio"
              accessibilityState={{ selected: on }}
              onPress={() => { onSelect(r.label); onClose(); }}>
              {on ? <View style={s.orb} /> : null}
              <View style={s.top}>
                <View style={[s.tile, { backgroundColor: on ? c.appColor : tone.bg }]}>
                  <AppIcon name={r.icon} size={18} color={on ? c.white : tone.fg} />
                </View>
                {on ? <View style={s.tick}><AppIcon name="check" size={13} color={c.white} strokeWidth={3} /></View> : null}
              </View>
              <AppText variant="sm" bold numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.85} style={on ? s.onText : undefined}>{r.label}</AppText>
              <AppText variant="xs" numberOfLines={2} style={on ? s.onMuted : s.muted}>{r.about}</AppText>
            </Pressable>
          );
        })}
      </View>
    </BottomSheet>
  );
};
export default RoleSheet;

const getStyles = (c: ThemeColorType) =>
  StyleSheet.create({
    flex: { flex: 1 },
    pillRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: rs(8) },
    pill: { flexDirection: 'row', alignItems: 'center', gap: rs(6), paddingLeft: rs(4), paddingRight: rs(10), paddingVertical: rs(4), borderRadius: rs(999), borderWidth: 1, borderColor: c.borderSubtle, backgroundColor: c.surface2 },
    pillDown: { opacity: 0.7 },
    pillIcon: { width: rs(22), height: rs(22), borderRadius: rs(11), alignItems: 'center', justifyContent: 'center' },
    grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: rs(8), marginTop: rs(10) },
    card: { width: '48.5%', gap: rs(2), padding: rs(12), borderRadius: rs(20), borderWidth: 1, borderColor: c.surface3, backgroundColor: c.cardColor, overflow: 'hidden' },
    cardOn: { borderColor: c.ink, backgroundColor: c.ink, shadowColor: '#000', shadowOpacity: 0.22, shadowRadius: 12, shadowOffset: { width: 0, height: 6 }, elevation: 6 },
    pressed: { opacity: 0.85, transform: [{ scale: 0.98 }] },
    // The same orb as the login hero: the chosen card carries the brand.
    orb: { position: 'absolute', width: rs(120), height: rs(120), borderRadius: rs(60), right: -rs(44), top: -rs(50), backgroundColor: 'rgba(200,16,46,0.28)' },
    top: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: rs(4) },
    tile: { width: rs(36), height: rs(36), borderRadius: rs(12), alignItems: 'center', justifyContent: 'center' },
    tick: { width: rs(24), height: rs(24), borderRadius: rs(12), alignItems: 'center', justifyContent: 'center', backgroundColor: c.appColor },
    onText: { color: c.white },
    onMuted: { color: c.inkMuted },
    muted: { color: c.textMuted },
  });
