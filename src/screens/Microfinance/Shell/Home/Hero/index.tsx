import React from 'react';
import { Pressable, View } from 'react-native';
import { AppIcon, AppText, Avatar } from '../../../../../components';
import { DarkTheme } from '../../../../../res/colors/DarkTheme';
import { useTheme } from '../../../../../utils/provider/themeProvider';
import { useToast } from '../../../../../utils/provider/toastProvider';
import { AgentUser } from '../../../../../reduxSaga/TypeRequest/auth/authTypes';
import { AttentionItem } from '../const';
import { longDate } from '../view';
import { getStyles } from './styles';

interface Props {
  user: AgentUser | null;
  /** Open rows of "Needs your attention": what the bell tells. */
  alerts: AttentionItem[];
  offline: boolean;
  /** The offline demo: records waiting to sync. */
  waiting: number | null;
  /** Demo switch: long-press on the greeting. */
  onToggleOffline: () => void;
  onOpenSync: () => void;
}

const greeting = () => {
  const h = new Date().getHours();
  return h < 12 ? 'Good morning,' : h < 17 ? 'Good afternoon,' : 'Good evening,';
};

// The header is graphite in both themes, so the sync pill uses the dark-theme tones.
const TONE = DarkTheme.themeColor.tone;

/** Graphite top of Home, always on screen: greeting, bell, date and branch, sync status. The work-queue tiles scroll under it. */
const Hero: React.FC<Props> = ({ user, alerts, offline, waiting, onToggleOffline, onOpenSync }) => {
  const { theme: { themeColor } } = useTheme();
  const styles = getStyles(themeColor);
  const toast = useToast();
  const syncLabel = waiting === null ? 'Offline' : `${waiting} to sync`;
  const pill = (label: string, tone: 'success' | 'warning') => (
    <View style={[styles.sync, { backgroundColor: TONE[tone].bg, borderColor: TONE[tone].border }]}>
      <View style={[styles.syncDot, { backgroundColor: TONE[tone].solid, shadowColor: TONE[tone].solid }]} />
      <AppText variant="xs" bold numberOfLines={1} style={{ color: TONE[tone].fg }}>{label}</AppText>
    </View>
  );
  return (
    <View style={styles.hero}>
      <View style={styles.row}>
        <Pressable style={styles.greeting} onLongPress={onToggleOffline} accessibilityHint="Long press to switch the offline demo">
          <Avatar name={user?.name ?? ''} chrome />
          <View style={styles.texts}>
            <AppText variant="xs" style={styles.hello}>{greeting()}</AppText>
            <AppText variant="h" numberOfLines={1} style={styles.name}>{[user?.name, user?.role].filter(Boolean).join(' · ')}</AppText>
          </View>
        </Pressable>
        <Pressable
          style={styles.bell}
          accessibilityRole="button"
          accessibilityLabel={`Notifications, ${alerts.length} open`}
          onPress={() => toast.show(alerts.length ? alerts.map(a => `${a.title}: ${a.count}`).join(' · ') : 'Nothing is waiting on you', { tone: 'info', icon: 'bell' })}>
          <AppIcon name="bell" size={22} color={themeColor.white} />
          {alerts.length ? <View style={styles.dot} /> : null}
        </Pressable>
      </View>
      <View style={styles.meta}>
        <View style={styles.metaItem}>
          <AppIcon name="calendar" size={14} color={themeColor.inkMuted} />
          <AppText variant="caption" numberOfLines={1} style={styles.date}>{longDate(new Date())}</AppText>
        </View>
        <View style={[styles.metaItem, styles.branch]}>
          {user?.branch ? <AppIcon name="mapPin" size={14} color={themeColor.inkMuted} /> : null}
          {/* Offline: the pill tells the state, so the code moves next to the branch name. */}
          <AppText variant="caption" numberOfLines={1} style={styles.date}>{[user?.branch, offline ? user?.branchCode : null].filter(Boolean).join(' · ')}</AppText>
        </View>
        {offline ? (
          <Pressable
            hitSlop={{ top: 12, bottom: 12, left: 8, right: 8 }}
            accessibilityRole="button"
            accessibilityLabel={`${syncLabel}. Open the sync queue`}
            onPress={onOpenSync}>
            {pill(syncLabel, 'warning')}
          </Pressable>
        ) : user?.branchCode ? (
          <View accessibilityLabel={`Branch code ${user.branchCode}`}>{pill(user.branchCode, 'success')}</View>
        ) : null}
      </View>
    </View>
  );
};

export default Hero;
