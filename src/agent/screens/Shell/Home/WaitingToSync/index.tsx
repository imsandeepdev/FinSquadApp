import React from 'react';
import { View } from 'react-native';
import { AppIcon, AppText, CountBadge, ListCard } from '../../../../../common/components';
import { useTheme } from '../../../../../common/utils/provider/themeProvider';
import SectionHead from '../SectionHead';
import { WAITING_TO_SYNC } from '../const';
import { styles } from './styles';

/** Offline only: what is saved on the phone, by kind, and which steps still need internet. */
const WaitingToSync: React.FC<{ onOpenQueue: () => void }> = ({ onOpenQueue }) => {
  const { theme: { themeColor } } = useTheme();
  return (
    <View style={styles.wrap}>
      <SectionHead title="Waiting to sync" right="Sync queue" onRight={onOpenQueue} />
      <ListCard
        items={WAITING_TO_SYNC.map(r => ({
          title: r.title,
          subtitle: r.subtitle,
          icon: r.icon,
          right: <CountBadge value={r.count} />,
        }))}
      />
      <View style={styles.note}>
        <AppIcon name="cloudOff" size={16} color={themeColor.textMuted} />
        <AppText variant="caption" tone="muted" style={styles.flex}>
          Aadhaar OTP, credit check, KFS OTP and penny drop wait for internet.
        </AppText>
      </View>
    </View>
  );
};

export default WaitingToSync;
