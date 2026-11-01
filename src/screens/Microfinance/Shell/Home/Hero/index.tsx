import React from 'react';
import { Pressable, View } from 'react-native';
import { AppIcon, AppText, Avatar, StatusChip } from '../../../../../components';
import { useTheme } from '../../../../../utils/provider/themeProvider';
import { useToast } from '../../../../../utils/provider/toastProvider';
import { OFFICER } from '../../../mock';
import HeroStats from '../HeroStats';
import { DATE_LINE, HERO_STATS, UNREAD_NOTIFICATIONS } from '../const';
import { getStyles } from './styles';

interface Props {
  offline: boolean;
  /** Records waiting to sync (shown while offline). */
  waiting: number;
  /** Demo switch: long-press on the greeting. */
  onToggleOffline: () => void;
  onOpenSync: () => void;
  onStat: (index: number) => void;
}

const greeting = () => {
  const h = new Date().getHours();
  return h < 12 ? 'Good morning,' : h < 17 ? 'Good afternoon,' : 'Good evening,';
};

/** Graphite top of Home: greeting, date and branch, bell, sync status, the four work-queue tiles. */
const Hero: React.FC<Props> = ({ offline, waiting, onToggleOffline, onOpenSync, onStat }) => {
  const { theme: { themeColor } } = useTheme();
  const styles = getStyles(themeColor);
  const toast = useToast();
  const syncLabel = offline ? `${waiting} to sync` : 'All synced';
  return (
    <View style={styles.hero}>
      <View style={styles.row}>
        <Pressable style={styles.greeting} onLongPress={onToggleOffline} accessibilityHint="Long press to switch the offline demo">
          <Avatar name={OFFICER.name} chrome />
          <View style={styles.texts}>
            <AppText variant="xs" style={styles.hello}>{greeting()}</AppText>
            <AppText variant="h" numberOfLines={1} style={styles.name}>{OFFICER.name} · {OFFICER.role}</AppText>
          </View>
        </Pressable>
        <Pressable
          style={styles.bell}
          accessibilityRole="button"
          accessibilityLabel={`Notifications, ${UNREAD_NOTIFICATIONS} unread`}
          onPress={() => toast.show('3 new: 1 sent back by credit, 2 GRT reminders', { tone: 'info', icon: 'bell' })}>
          <AppIcon name="bell" size={22} color={themeColor.white} />
          <View style={styles.dot} />
        </Pressable>
      </View>
      <View style={styles.meta}>
        <AppText variant="xs" numberOfLines={2} style={styles.date}>{DATE_LINE}</AppText>
        <Pressable
          hitSlop={{ top: 12, bottom: 12, left: 8, right: 8 }}
          accessibilityRole="button"
          accessibilityLabel={`${syncLabel}. Open the sync queue`}
          onPress={onOpenSync}>
          <StatusChip tone={offline ? 'warning' : 'success'} icon={offline ? 'wifiOff' : 'check'} size="sm" keepCase label={syncLabel} />
        </Pressable>
      </View>
      <HeroStats items={HERO_STATS} onPress={onStat} />
    </View>
  );
};

export default Hero;
