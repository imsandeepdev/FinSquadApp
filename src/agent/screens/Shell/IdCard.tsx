import React from 'react';
import { StyleSheet, View } from 'react-native';
import { AppIcon, AppText, Avatar, Card } from '../../../common/components';
import { responsiveSize as rs } from '../../../common/res';
import { useTheme } from '../../../common/utils/provider/themeProvider';
import { AgentUser } from '../../../reduxSaga/TypeRequest/auth/authTypes';

/** The officer's graphite ID card, with the brand orbs of Login and the More tab: Settings and My profile. */
const IdCard: React.FC<{ user: AgentUser | null }> = ({ user }) => {
  const { theme: { themeColor: c } } = useTheme();
  return (
    <Card style={[s.card, { backgroundColor: c.ink }]}>
      <View style={s.orbBig} />
      <View style={s.orbSmall} />
      <View style={s.top}>
        <View style={[s.ring, { borderColor: c.appColor }]}>
          <Avatar name={user?.name ?? ''} size={56} chrome />
        </View>
        <View style={s.text}>
          <AppText variant="h" numberOfLines={1} style={{ color: c.white }}>{user?.name ?? ''}</AppText>
          <AppText variant="sm" numberOfLines={1} style={{ color: c.inkMuted }}>{user?.role ?? ''}</AppText>
        </View>
        <View style={[s.duty, { backgroundColor: c.tone.success.bg }]}>
          <View style={[s.dutyDot, { backgroundColor: c.tone.success.solid }]} />
          <AppText variant="xs" bold style={{ color: c.tone.success.fg }}>Logged in</AppText>
        </View>
      </View>
      {user ? (
        <View style={s.tags}>
          {([['user', `Staff ID ${user.empCode}`], ['mapPin', [user.branch, user.branchCode].filter(Boolean).join(' · ')]] as const).map(([icon, label]) => (
            <View key={label} style={[s.tag, { backgroundColor: c.ink2 }]}>
              <AppIcon name={icon} size={14} color={c.inkMuted} />
              <AppText variant="xs" bold style={{ color: c.white }}>{label}</AppText>
            </View>
          ))}
        </View>
      ) : null}
    </Card>
  );
};

const s = StyleSheet.create({
  card: { gap: rs(14), overflow: 'hidden' },
  orbBig: { position: 'absolute', width: rs(200), height: rs(200), borderRadius: rs(100), right: -rs(70), top: -rs(90), backgroundColor: 'rgba(200,16,46,0.22)' },
  orbSmall: { position: 'absolute', width: rs(100), height: rs(100), borderRadius: rs(50), left: -rs(34), bottom: -rs(44), backgroundColor: 'rgba(255,255,255,0.05)' },
  top: { flexDirection: 'row', alignItems: 'center', gap: rs(14) },
  ring: { padding: rs(3), borderRadius: rs(40), borderWidth: 2 },
  text: { flex: 1, gap: rs(2) },
  duty: { flexDirection: 'row', alignItems: 'center', gap: rs(6), paddingHorizontal: rs(10), paddingVertical: rs(5), borderRadius: rs(999) },
  dutyDot: { width: rs(7), height: rs(7), borderRadius: rs(4) },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: rs(6) },
  tag: { flexDirection: 'row', alignItems: 'center', gap: rs(6), paddingHorizontal: rs(10), paddingVertical: rs(5), borderRadius: rs(999) },
});

export default IdCard;
